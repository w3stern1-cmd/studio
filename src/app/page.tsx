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

  const [backdropColor, setBackdropColor] = useState('#26222B')
  const [appTextColor, setAppTextColor] = useState<'white' | 'black'>('white')

  // Sync preferences from Firestore
  useEffect(() => {
    if (profile?.backdropColor) {
      setBackdropColor(profile.backdropColor)
    }
    if (profile?.appTextColor) {
      setAppTextColor(profile.appTextColor)
    }
  }, [profile])

  const handlePreferenceChange = (updates: Partial<UserProfile>) => {
    if (!firestore || !userId) return
    
    if (updates.backdropColor) setBackdropColor(updates.backdropColor)
    if (updates.appTextColor) setAppTextColor(updates.appTextColor)
    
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

  const reorderWallet = (walletId: string, direction: 'up' | 'down') => {
    if (!firestore || !userId || !wallets) return
    
    const index = wallets.findIndex(w => w.id === walletId)
    if (index === -1) return
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === wallets.length - 1) return

    const targetIndex = direction === 'up' ? index - 1 : index + 1
    const currentWallet = wallets[index]
    const otherWallet = wallets[targetIndex]

    const currentRef = doc(firestore, 'users', userId, 'wallets', currentWallet.id)
    const otherRef = doc(firestore, 'users', userId, 'wallets', otherWallet.id)

    // Swap orderIndex values
    updateDoc(currentRef, { orderIndex: otherWallet.orderIndex })
    updateDoc(otherRef, { orderIndex: currentWallet.orderIndex })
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
      <div className="h-full flex items-center justify-center bg-[#26222B]">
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
    <div className={cn(
      "relative h-full flex flex-col max-w-lg mx-auto overflow-hidden transition-colors duration-300",
      appTextColor === 'white' ? "text-white" : "text-black"
    )}>
      <div 
        className="fixed inset-0 -z-10 transition-colors duration-1000 ease-in-out" 
        style={{ backgroundColor: backdropColor }} 
      />
      <div className="fixed top-0 left-0 right-0 h-[50vh] bg-gradient-to-b from-white/5 to-transparent -z-10 blur-3xl rounded-full translate-y-[-50%]" />
      
      <div className="flex-1 overflow-hidden relative">
        {activePage === 'wallets' && (
          <WalletsPage 
            wallets={wallets || []} 
            onAddWallet={addWallet} 
            onDeleteWallet={deleteWallet}
            onReorderWallet={reorderWallet}
            backdropColor={backdropColor}
            onBackdropColorChange={(c) => handlePreferenceChange({ backdropColor: c })}
            appTextColor={appTextColor}
            onTextColorChange={(t) => handlePreferenceChange({ appTextColor: t })}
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

      <Navigation activePage={activePage} setActivePage={setActivePage} />
    </div>
  )
}
