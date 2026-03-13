"use client"

import React, { useState } from 'react'
import { Navigation } from '@/components/Navigation'
import { WalletsPage } from '@/components/wallets/WalletsPage'
import { InsightsPage } from '@/components/insights/InsightsPage'
import { TransactionsPage } from '@/components/transactions/TransactionsPage'
import { Wallet, Transaction } from '@/lib/types'
import { useUser, useFirestore, useCollection, useDoc } from '@/firebase'
import { collection, addDoc, updateDoc, doc, setDoc } from 'firebase/firestore'
import { useMemoFirebase } from '@/firebase/firestore/use-memo-firebase'
import { Button } from '@/components/ui/button'
import { LogIn } from 'lucide-react'
import { errorEmitter } from '@/firebase/error-emitter'
import { FirestorePermissionError } from '@/firebase/errors'

type NavPage = 'wallets' | 'insights' | 'transactions'

export default function Home() {
  const { user, loading: authLoading } = useUser()
  const db = useFirestore()
  const [activePage, setActivePage] = useState<NavPage>('wallets')

  // Wallets data
  const walletsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return collection(db, 'users', user.uid, 'wallets')
  }, [db, user])
  const { data: wallets = [], loading: walletsLoading } = useCollection<Wallet>(walletsQuery)

  // Transactions data
  const transactionsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return collection(db, 'users', user.uid, 'transactions')
  }, [db, user])
  const { data: transactions = [], loading: transactionsLoading } = useCollection<Transaction>(transactionsQuery)

  // User profile settings
  const profileRef = useMemoFirebase(() => {
    if (!db || !user) return null
    return doc(db, 'users', user.uid)
  }, [db, user])
  const { data: profile } = useDoc<{ backdropColor: string }>(profileRef)

  const backdropColor = profile?.backdropColor || '#26222B'

  const setBackdropColor = (color: string) => {
    if (!db || !user) return
    const ref = doc(db, 'users', user.uid)
    setDoc(ref, { backdropColor: color }, { merge: true }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: ref.path,
        operation: 'update',
        requestResourceData: { backdropColor: color }
      }))
    })
  }

  const addWallet = (walletData: Partial<Wallet>) => {
    if (!db || !user) return
    const walletsCol = collection(db, 'users', user.uid, 'wallets')
    addDoc(walletsCol, {
      name: walletData.name || 'New Wallet',
      balance: walletData.balance || 0,
      goalAmount: walletData.goalAmount || null,
      color: walletData.color || '#7E70CC',
      icon: walletData.icon || '💰',
    }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: walletsCol.path,
        operation: 'create',
        requestResourceData: walletData
      }))
    })
  }

  const addTransaction = (txData: Partial<Transaction>) => {
    if (!db || !user) return
    const txCol = collection(db, 'users', user.uid, 'transactions')
    
    // Save transaction
    addDoc(txCol, {
      type: txData.type || 'expense',
      amount: txData.amount || 0,
      description: txData.description || 'Untitled',
      date: txData.date || new Date().toISOString().split('T')[0],
      isRecurring: txData.isRecurring || false,
      frequency: txData.frequency || 'one-time',
      walletAllocations: txData.walletAllocations || []
    }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: txCol.path,
        operation: 'create',
        requestResourceData: txData
      }))
    })

    // Update wallet balances in Firestore
    txData.walletAllocations?.forEach(alloc => {
      const wallet = wallets.find(w => w.id === alloc.walletId)
      if (wallet && db && user) {
        const walletRef = doc(db, 'users', user.uid, 'wallets', wallet.id)
        const change = txData.type === 'income' ? alloc.amount : -alloc.amount
        updateDoc(walletRef, {
          balance: (wallet.balance || 0) + change
        }).catch(async () => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: walletRef.path,
            operation: 'update',
            requestResourceData: { balance: (wallet.balance || 0) + change }
          }))
        })
      }
    })
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#1A181F] p-6 text-center space-y-6">
        <div className="w-24 h-24 rounded-3xl bg-primary/20 flex items-center justify-center text-5xl">🏦</div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Welcome to AuraFlow</h1>
          <p className="text-muted-foreground max-w-xs mx-auto">Sign in to securely manage your finances across all your accounts.</p>
        </div>
        <Button 
          size="lg" 
          className="rounded-2xl px-8 py-6 h-auto text-lg font-bold gap-3"
          onClick={() => {
            // This is handled by the Studio environment usually, but for UI:
            alert("Please sign in using the Firebase panel to get started.")
          }}
        >
          <LogIn /> Get Started
        </Button>
      </div>
    )
  }

  return (
    <div className="relative h-full flex flex-col max-w-lg mx-auto overflow-hidden">
      {/* Dynamic App Background Layer */}
      <div 
        className="fixed inset-0 -z-10 transition-colors duration-700 ease-in-out" 
        style={{ backgroundColor: backdropColor }} 
      />
      <div className="fixed top-0 left-0 right-0 h-96 bg-gradient-to-b from-primary/10 to-transparent -z-10 blur-3xl rounded-full translate-y-[-50%]" />
      
      {/* Content Area */}
      <div className="flex-1 overflow-hidden relative">
        {activePage === 'wallets' && (
          <WalletsPage 
            wallets={wallets} 
            onAddWallet={addWallet} 
            backdropColor={backdropColor}
            onBackdropColorChange={setBackdropColor}
          />
        )}
        {activePage === 'insights' && <InsightsPage wallets={wallets} transactions={transactions} />}
        {activePage === 'transactions' && <TransactionsPage wallets={wallets} transactions={transactions} onAddTransaction={addTransaction} />}
      </div>

      {/* Persistent Navigation */}
      <Navigation activePage={activePage} setActivePage={setActivePage} />
    </div>
  )
}
