"use client"

import React, { useState } from 'react'
import { Wallet } from '@/lib/types'
import { WalletCard } from './WalletCard'
import { Button } from '@/components/ui/button'
import { Plus, Settings2, Info } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface WalletsPageProps {
  wallets: Wallet[]
  onAddWallet: (wallet: Partial<Wallet>) => void
}

export const WalletsPage: React.FC<WalletsPageProps> = ({ wallets, onAddWallet }) => {
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [activeWalletId, setActiveWalletId] = useState<string | null>(null)
  const [newWallet, setNewWallet] = useState({
    name: '',
    goalAmount: '',
    color: '#7E70CC',
    icon: '💰'
  })

  const handleAdd = () => {
    onAddWallet({
      ...newWallet,
      balance: 0,
      goalAmount: newWallet.goalAmount ? parseFloat(newWallet.goalAmount) : undefined
    })
    setIsAddOpen(false)
    setNewWallet({ name: '', goalAmount: '', color: '#7E70CC', icon: '💰' })
  }

  const handleWalletClick = (id: string) => {
    setActiveWalletId(activeWalletId === id ? null : id)
  }

  return (
    <div className="flex flex-col h-full animate-fade-in relative">
      <header className="px-6 pt-12 pb-2 flex justify-between items-center z-20">
        <h1 className="text-3xl font-bold tracking-tight">Wallets</h1>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" className="rounded-full bg-white/5 hover:bg-white/10">
            <Settings2 size={20} />
          </Button>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="icon" className="rounded-full bg-accent hover:bg-accent/90">
                <Plus size={24} />
              </Button>
            </DialogTrigger>
            <DialogContent className="apple-glass bg-black/80 text-white border-white/10 sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>New Wallet</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Wallet Name</Label>
                  <Input 
                    id="name" 
                    placeholder="E.g. Savings, Rent" 
                    value={newWallet.name}
                    onChange={(e) => setNewWallet({...newWallet, name: e.target.value})}
                    className="bg-white/5 border-white/10 focus:ring-accent" 
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="goal">Goal Amount (€)</Label>
                  <Input 
                    id="goal" 
                    type="number" 
                    placeholder="Optional" 
                    value={newWallet.goalAmount}
                    onChange={(e) => setNewWallet({...newWallet, goalAmount: e.target.value})}
                    className="bg-white/5 border-white/10 focus:ring-accent" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Color</Label>
                    <input 
                      type="color" 
                      value={newWallet.color}
                      onChange={(e) => setNewWallet({...newWallet, color: e.target.value})}
                      className="h-10 w-full rounded-md bg-transparent border-none cursor-pointer" 
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Icon (Emoji)</Label>
                    <Input 
                      placeholder="Emoji" 
                      value={newWallet.icon}
                      onChange={(e) => setNewWallet({...newWallet, icon: e.target.value})}
                      className="bg-white/5 border-white/10" 
                    />
                  </div>
                </div>
                <Button onClick={handleAdd} className="mt-4 bg-accent text-white">Create Wallet</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-6 pb-40 no-scrollbar pt-4">
        {wallets.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-muted-foreground text-center">
            <p className="opacity-50">No wallets yet.<br/>Tap + to add your first account.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {wallets.map((wallet, index) => (
              <WalletCard 
                key={wallet.id} 
                wallet={wallet} 
                index={index}
                isActive={activeWalletId === wallet.id}
                onClick={() => handleWalletClick(wallet.id)}
              />
            ))}
          </div>
        )}

        {activeWalletId && (
          <div className="mt-8 animate-fade-in p-4 apple-glass rounded-3xl bg-white/5 border-white/5 text-center">
            <div className="flex items-center justify-center gap-2 text-accent mb-2">
              <Info size={16} />
              <span className="text-xs font-bold uppercase tracking-widest">Active Wallet</span>
            </div>
            <p className="text-sm text-muted-foreground">This wallet is currently focused. Tap again to collapse.</p>
          </div>
        )}
      </main>
    </div>
  )
}
