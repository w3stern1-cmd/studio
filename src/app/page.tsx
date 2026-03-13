"use client"

import React, { useState } from 'react'
import { Navigation } from '@/components/Navigation'
import { WalletsPage } from '@/components/wallets/WalletsPage'
import { InsightsPage } from '@/components/insights/InsightsPage'
import { TransactionsPage } from '@/components/transactions/TransactionsPage'
import { Wallet, Transaction } from '@/lib/types'

type NavPage = 'wallets' | 'insights' | 'transactions'

export default function Home() {
  const [activePage, setActivePage] = useState<NavPage>('wallets')
  const [backdropColor, setBackdropColor] = useState('#26222B')
  const [wallets, setWallets] = useState<Wallet[]>([
    {
      id: '1',
      name: 'Primary Wallet',
      balance: 1250.50,
      goalAmount: 5000,
      color: '#7E70CC',
      icon: '💳'
    },
    {
      id: '2',
      name: 'Holiday Fund',
      balance: 450.00,
      goalAmount: 2000,
      color: '#2673DE',
      icon: '🏖️'
    }
  ])

  const [transactions, setTransactions] = useState<Transaction[]>([])

  const addWallet = (walletData: Partial<Wallet>) => {
    const newWallet: Wallet = {
      id: Math.random().toString(36).substr(2, 9),
      name: walletData.name || 'New Wallet',
      balance: walletData.balance || 0,
      goalAmount: walletData.goalAmount,
      color: walletData.color || '#7E70CC',
      icon: walletData.icon || '💰',
    }
    setWallets([...wallets, newWallet])
  }

  const addTransaction = (txData: Partial<Transaction>) => {
    const newTx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      type: txData.type || 'expense',
      amount: txData.amount || 0,
      description: txData.description || 'Untitled',
      date: txData.date || new Date().toISOString().split('T')[0],
      isRecurring: txData.isRecurring || false,
      frequency: txData.frequency,
      walletAllocations: txData.walletAllocations || []
    }
    
    // Update wallet balances
    setWallets(currentWallets => currentWallets.map(w => {
      const allocation = newTx.walletAllocations.find(a => a.walletId === w.id)
      if (allocation) {
        const change = newTx.type === 'income' ? allocation.amount : -allocation.amount
        return { ...w, balance: w.balance + change }
      }
      return w
    }))

    setTransactions([newTx, ...transactions])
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
