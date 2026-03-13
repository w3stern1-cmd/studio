"use client"

import React, { useState, useEffect } from 'react'
import { Navigation } from '@/components/Navigation'
import { WalletsPage } from '@/components/wallets/WalletsPage'
import { InsightsPage } from '@/components/insights/InsightsPage'
import { TransactionsPage } from '@/components/transactions/TransactionsPage'
import { AuthPage } from '@/components/auth/AuthPage'
import { Wallet, Transaction, UserProfile } from '@/lib/types'
import { useFirestore, useCollection, useDoc, useMemoFirebase, useUser } from '@/firebase'
import { collection, doc, setDoc, addDoc, deleteDoc, serverTimestamp, query, orderBy, updateDoc } from 'firebase/firestore'
import { errorEmitter } from '@/firebase/error-emitter'
import { FirestorePermissionError } from '@/firebase/errors'
import { cn } from '@/lib/utils'

type NavPage = 'wallets' | 'insights' | 'transactions'

function hexToHSL(hex: string) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return '0 0% 100%';
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.substring(1, 3), 16);
    g = parseInt(hex.substring(3, 5), 16);
    b = parseInt(hex.substring(5, 7), 16);
  }
  r /= 255; g /= 255; b /= 255;
  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export default function Home() {
  const [activePage, setActivePage] = useState<NavPage>('wallets')
  const { user, isUserLoading } = useUser()
  const firestore = useFirestore()
  
  const userId = user?.uid

  // Fetch Wallets sorted by orderIndex
  const walletsQuery = useMemoFirebase(() => {
    if (!firestore || !userId) return null
    return query(collection(firestore, 'users', userId, 'wallets'), orderBy('orderIndex', 'asc'))
  }, [firestore, userId])
  const { data: wallets } = useCollection<Wallet>(walletsQuery)

  // Fetch Transactions sorted by date
  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !userId) return null
    return query(collection(firestore, 'users', userId, 'transactions'), orderBy('date', 'desc'))
  }, [firestore, userId])
  const { data: transactions } = useCollection<Transaction>(transactionsQuery)

  // Fetch User Profile for preferences
  const profileRef = useMemoFirebase(() => {
    if (!firestore || !userId) return null
    return doc(firestore, 'users', userId)
  }, [firestore, userId])
  const { data: profile } = useDoc<UserProfile>(profileRef)

  const [appBackgroundColor, setAppBackgroundColor] = useState('#26222B')
  const [appTextColor, setAppTextColor] = useState<'white' | 'black'>('white')
  const [appAccentColor, setAppAccentColor] = useState('#7E70CC')

  // Sync preferences from Firestore
  useEffect(() => {
    if (profile) {
      if (profile.appBackgroundColor) setAppBackgroundColor(profile.appBackgroundColor)
      if (profile.appTextColor) setAppTextColor(profile.appTextColor)
      if (profile.appAccentColor) {
        setAppAccentColor(profile.appAccentColor)
        const hsl = hexToHSL(profile.appAccentColor)
        document.documentElement.style.setProperty('--accent', hsl)
        document.documentElement.style.setProperty('--primary', hsl)
        document.documentElement.style.setProperty('--ring', hsl)
      }
    }
  }, [profile])

  const handlePreferenceChange = (updates: Partial<UserProfile>) => {
    if (!firestore || !userId) return
    
    // Optimistic local state updates
    if (updates.appBackgroundColor) setAppBackgroundColor(updates.appBackgroundColor)
    if (updates.appTextColor) setAppTextColor(updates.appTextColor)
    if (updates.appAccentColor) {
      setAppAccentColor(updates.appAccentColor)
      const hsl = hexToHSL(updates.appAccentColor)
      document.documentElement.style.setProperty('--accent', hsl)
      document.documentElement.style.setProperty('--primary', hsl)
      document.documentElement.style.setProperty('--ring', hsl)
    }
    
    const userRef = doc(firestore, 'users', userId)
    setDoc(userRef, { ...updates, id: userId }, { merge: true })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: { ...updates, id: userId }
        }))
      })
  }

  const addWallet = (walletData: Partial<Wallet>) => {
    if (!firestore || !userId) return
    
    const walletsRef = collection(firestore, 'users', userId, 'wallets')
    const currentWalletsCount = wallets?.length || 0
    
    addDoc(walletsRef, {
      name: walletData.name || 'New Wallet',
      balance: walletData.balance || 0,
      goalAmount: walletData.goalAmount || null,
      color: walletData.color || '#7E70CC',
      icon: walletData.icon || 'Wallet',
      iconType: walletData.iconType || 'icon',
      orderIndex: currentWalletsCount,
      createdAt: serverTimestamp(),
      userId: userId
    }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: walletsRef.path,
        operation: 'create',
        requestResourceData: walletData
      }))
    })
  }

  const deleteWallet = (walletId: string) => {
    if (!firestore || !userId) return
    const walletRef = doc(firestore, 'users', userId, 'wallets', walletId)
    deleteDoc(walletRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: walletRef.path,
        operation: 'delete'
      }))
    })
  }

  const reorderWallet = (walletId: string, direction: 'forward' | 'backward') => {
    if (!firestore || !userId || !wallets) return
    
    const index = wallets.findIndex(w => w.id === walletId)
    if (index === -1) return
    
    // In our stacked list: 
    // Index 0 is the bottom card (farthest back).
    // Index length-1 is the top card (closest to user).
    if (direction === 'backward' && index === 0) return
    if (direction === 'forward' && index === wallets.length - 1) return

    const targetIndex = direction === 'backward' ? index - 1 : index + 1
    const currentWallet = wallets[index]
    const otherWallet = wallets[targetIndex]

    const currentRef = doc(firestore, 'users', userId, 'wallets', currentWallet.id)
    const otherRef = doc(firestore, 'users', userId, 'wallets', otherWallet.id)

    // Ensure we have numbers for orderIndex, fallback to array index if missing
    const currentOrder = typeof currentWallet.orderIndex === 'number' ? currentWallet.orderIndex : index
    const otherOrder = typeof otherWallet.orderIndex === 'number' ? otherWallet.orderIndex : targetIndex

    // Swap orderIndex values
    updateDoc(currentRef, { orderIndex: otherOrder }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: currentRef.path,
        operation: 'update',
        requestResourceData: { orderIndex: otherOrder }
      }))
    })
    
    updateDoc(otherRef, { orderIndex: currentOrder }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: otherRef.path,
        operation: 'update',
        requestResourceData: { orderIndex: currentOrder }
      }))
    })
  }

  const addTransaction = (txData: Partial<Transaction>) => {
    if (!firestore || !userId || !wallets) return

    const txsRef = collection(firestore, 'users', userId, 'transactions')
    const newTx = {
      type: txData.type || 'expense',
      amount: txData.amount || 0,
      description: txData.description || 'Untitled',
      date: txData.date || new Date().toISOString().split('T')[0],
      isRecurring: txData.isRecurring || false,
      frequency: txData.frequency || 'one-time',
      walletAllocations: txData.walletAllocations || [],
      createdAt: serverTimestamp(),
      userId: userId
    }

    addDoc(txsRef, newTx).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: txsRef.path,
        operation: 'create',
        requestResourceData: newTx
      }))
    })

    // Update wallet balances automatically
    newTx.walletAllocations.forEach(allocation => {
      const wallet = wallets.find(w => w.id === allocation.walletId)
      if (wallet) {
        const change = newTx.type === 'income' ? allocation.amount : -allocation.amount
        const newBalance = wallet.balance + change
        const walletRef = doc(firestore, 'users', userId, 'wallets', wallet.id)
        
        setDoc(walletRef, { balance: newBalance }, { merge: true })
          .catch(async () => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: walletRef.path,
              operation: 'update',
              requestResourceData: { balance: newBalance }
            }))
          })
      }
    })
  }

  const deleteTransaction = (transactionId: string) => {
    if (!firestore || !userId || !transactions || !wallets) return
    
    const tx = transactions.find(t => t.id === transactionId)
    if (!tx) return

    const txRef = doc(firestore, 'users', userId, 'transactions', transactionId)
    
    // Reverse the balance changes before deleting
    tx.walletAllocations.forEach(allocation => {
      const wallet = wallets.find(w => w.id === allocation.walletId)
      if (wallet) {
        // Reverse: if it was income (add), we subtract. if it was expense (sub), we add.
        const change = tx.type === 'income' ? -allocation.amount : allocation.amount
        const newBalance = wallet.balance + change
        const walletRef = doc(firestore, 'users', userId, 'wallets', wallet.id)
        
        setDoc(walletRef, { balance: newBalance }, { merge: true })
          .catch(async () => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: walletRef.path,
              operation: 'update',
              requestResourceData: { balance: newBalance }
            }))
          })
      }
    })

    deleteDoc(txRef).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: txRef.path,
        operation: 'delete'
      }))
    })
  }

  if (isUserLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0D0C10]">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-16 w-16 bg-white/10 rounded-full" />
          <div className="h-4 w-24 bg-white/10 rounded-full" />
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  return (
    <div className="h-full flex items-center justify-center bg-[#0D0C10]">
      {/* Outer background for desktop views */}
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-tr from-[#1A1820] to-[#0D0C10]" />
      
      {/* iPhone 15 Pro Max Ratio Container */}
      <div 
        className={cn(
          "relative w-full max-w-[430px] h-full md:h-[92vh] flex flex-col overflow-hidden transition-all duration-300 md:rounded-[3.5rem] md:shadow-[0_0_80px_rgba(0,0,0,0.6)] md:border-[12px] md:border-[#1E1C24] md:my-auto",
          appTextColor === 'white' ? "text-white" : "text-black"
        )}
        style={{ backgroundColor: appBackgroundColor }}
      >
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 left-0 right-0 h-[50%] bg-gradient-to-b from-white/5 to-transparent z-0 blur-3xl opacity-20 pointer-events-none" />
        
        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden relative z-10">
          {activePage === 'wallets' && (
            <WalletsPage 
              wallets={wallets || []} 
              onAddWallet={addWallet} 
              onDeleteWallet={deleteWallet}
              onReorderWallet={reorderWallet}
              appBackgroundColor={appBackgroundColor}
              onBackdropColorChange={(c) => handlePreferenceChange({ appBackgroundColor: c })}
              appTextColor={appTextColor}
              onTextColorChange={(t) => handlePreferenceChange({ appTextColor: t })}
              appAccentColor={appAccentColor}
              onAccentColorChange={(c) => handlePreferenceChange({ appAccentColor: c })}
            />
          )}
          {activePage === 'insights' && <InsightsPage wallets={wallets || []} transactions={transactions || []} />}
          {activePage === 'transactions' && (
            <TransactionsPage 
              wallets={wallets || []} 
              transactions={transactions || []} 
              onAddTransaction={addTransaction} 
              onDeleteTransaction={deleteTransaction}
            />
          )}
        </div>

        {/* Device Safe Area Footer / Navigation */}
        <Navigation activePage={activePage} setActivePage={setActivePage} />
        
        {/* iOS Home Indicator (visual only) */}
        <div className="hidden md:block absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1.5 bg-white/10 rounded-full z-50 pointer-events-none" />
      </div>
    </div>
  )
}
