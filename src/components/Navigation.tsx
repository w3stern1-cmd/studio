"use client"

import React from 'react'
import { Wallet, BarChart3, List } from 'lucide-react'
import { cn } from '@/lib/utils'

type NavPage = 'wallets' | 'insights' | 'transactions'

interface NavigationProps {
  activePage: NavPage
  setActivePage: (page: NavPage) => void
}

export const Navigation: React.FC<NavigationProps> = ({ activePage, setActivePage }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 flex justify-center pb-8 pt-4 px-6 pointer-events-none z-[100]">
      <div className="apple-glass rounded-full flex items-center justify-between px-8 py-3 w-full max-w-sm pointer-events-auto shadow-2xl bg-black/40">
        <button
          onClick={() => setActivePage('wallets')}
          className={cn(
            "p-2 rounded-full transition-all duration-300",
            activePage === 'wallets' ? "text-accent bg-accent/20 scale-110" : "text-muted-foreground hover:text-white"
          )}
        >
          <Wallet size={24} strokeWidth={activePage === 'wallets' ? 2.5 : 2} />
        </button>

        <button
          onClick={() => setActivePage('insights')}
          className={cn(
            "p-2 rounded-full transition-all duration-300",
            activePage === 'insights' ? "text-accent bg-accent/20 scale-110" : "text-muted-foreground hover:text-white"
          )}
        >
          <BarChart3 size={24} strokeWidth={activePage === 'insights' ? 2.5 : 2} />
        </button>

        <button
          onClick={() => setActivePage('transactions')}
          className={cn(
            "p-2 rounded-full transition-all duration-300",
            activePage === 'transactions' ? "text-accent bg-accent/20 scale-110" : "text-muted-foreground hover:text-white"
          )}
        >
          <List size={24} strokeWidth={activePage === 'transactions' ? 2.5 : 2} />
        </button>
      </div>
    </div>
  )
}
