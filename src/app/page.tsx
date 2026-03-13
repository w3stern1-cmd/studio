
"use client"

import React, { useState, useEffect } from 'react'
import { Navigation } from '@/components/Navigation'
import { WalletsPage } from '@/components/wallets/WalletsPage'
import { InsightsPage } from '@/components/insights/InsightsPage'
import { TransactionsPage } from '@/components/transactions/TransactionsPage'
import { Wallet, Transaction } from '@/lib/types'
import { useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase'
import { collection, doc, setDoc, addDoc, serverTimestamp, query, orderBy } from 'firebase/firestore'
import { errorEmitter } from '@/firebase/error-emitter'
import { FirestorePermissionError } from '@/firebase/errors'

type NavPage = 'wallets' | 'insights' | 'transactions'

export default function Home() {
  const [activePage, setActivePage] = useState<NavPage>('wallets')
  const firestore = useFirestore()
  
  // A consistent ID for persistence in this prototype
  const userId = 'prototype-aura-user-001'

  // Fetch Wallets with real-time sync
  const walletsQuery = useMemoFirebase(() => {
    if (!firestore) return null
    return collection(firestore, 'users', userId, 'wallets')
  }, [firestore, userId])
  const { data: wallets } = useCollection<Wallet>(walletsQuery)

  // Fetch Transactions sorted by date
  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore) return null
    return query(collection(firestore, 'users', userId, 'transactions'), orderBy('date', 'desc'))
  }, [firestore, userId])
  const { data: transactions } = useCollection<Transaction>(transactionsQuery)

  // Fetch User Profile for backdrop color persistence
  const profileRef = useMemoFirebase(() => {
    if (!firestore) return null
    return doc(firestore, 'users', userId)
  }, [firestore, userId])
  const { data: profile } = useDoc<any>(profileRef)

  const [backdropColor, setBackdropColor] = useState('#26222B')

  // Sync backdrop color from Firestore whenever it changes
  useEffect(() => {
    if (profile?.backdropColor) {
      setBackdropColor(profile.backdropColor)
    }
  }, [profile])

  const handleBackdropColorChange = (color: string) => {
    setBackdropColor(color)
    if (!firestore) return
    
    const userRef = doc(firestore, 'users', userId)
    setDoc(userRef, { backdropColor: color }, { merge: true })
      .catch(async () => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: { backdropColor: color }
        }))
      })
  }

  const addWallet = (walletData: Partial<Wallet>) => {
    if (!firestore) return
    
    const walletsRef = collection(firestore, 'users', userId, 'wallets')
    addDoc(walletsRef, {
      name: walletData.name || 'New Wallet',
      balance: walletData.balance || 0,
      goalAmount: walletData.goalAmount || null,
      color: walletData.color || '#7E70CC',
      icon: walletData.icon || '💰',
      createdAt: serverTimestamp()
    }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: walletsRef.path,
        operation: 'create',
        requestResourceData: walletData
      }))
    })
  }

  const addTransaction = (txData: Partial<Transaction>) => {
    if (!firestore) return

    const txsRef = collection(firestore, 'users', userId, 'transactions')
    const newTx = {
      type: txData.type || 'expense',
      amount: txData.amount || 0,
      description: txData.description || 'Untitled',
      date: txData.date || new Date().toISOString().split('T')[0],
      isRecurring: txData.isRecurring || false,
      frequency: txData.frequency || 'one-time',
      walletAllocations: txData.walletAllocations || [],
      createdAt: serverTimestamp()
    }

    addDoc(txsRef, newTx).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: txsRef.path,
        operation: 'create',
        requestResourceData: newTx
      }))
    })

    // Update wallet balances automatically across all affected wallets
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

  return (
    <div className="relative h-full flex flex-col max-w-lg mx-auto overflow-hidden">
      {/* Persistent Dynamic Background */}
      <div 
        className="fixed inset-0 -z-10 transition-colors duration-1000 ease-in-out" 
        style={{ backgroundColor: backdropColor }} 
      />
      <div className="fixed top-0 left-0 right-0 h-[50vh] bg-gradient-to-b from-white/5 to-transparent -z-10 blur-3xl rounded-full translate-y-[-50%]" />
      
      <div className="flex-1 overflow-hidden relative">
        {activePage === 'wallets' && (
          <WalletsPage 
            wallets={wallets} 
            onAddWallet={addWallet} 
            backdropColor={backdropColor}
            onBackdropColorChange={handleBackdropColorChange}
          />
        )}
        {activePage === 'insights' && <InsightsPage wallets={wallets} transactions={transactions} />}
        {activePage === 'transactions' && (
          <TransactionsPage 
            wallets={wallets} 
            transactions={transactions} 
            onAddTransaction={addTransaction} 
          />
        )}
      </div>

      <Navigation activePage={activePage} setActivePage={setActivePage} />
    </div>
  )
}
