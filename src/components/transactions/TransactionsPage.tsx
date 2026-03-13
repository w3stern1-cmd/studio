"use client"

import React, { useState } from 'react'
import { Wallet, Transaction, TransactionType, Frequency } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Plus, Search, Calendar, Repeat } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { suggestTransactionDetails } from '@/ai/flows/suggest-transaction-details'
import { useToast } from '@/hooks/use-toast'

interface TransactionsPageProps {
  wallets: Wallet[]
  transactions: Transaction[]
  onAddTransaction: (tx: Partial<Transaction>) => void
}

export const TransactionsPage: React.FC<TransactionsPageProps> = ({ wallets, transactions, onAddTransaction }) => {
  const [isAddOpen, setIsAddOpen] = useState(false)
  const { toast } = useToast()
  
  const [newTx, setNewTx] = useState({
    type: 'expense' as TransactionType,
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    isRecurring: false,
    frequency: 'one-time' as Frequency,
    walletId: wallets[0]?.id || ''
  })

  const [aiLoading, setAiLoading] = useState(false)

  const handleSuggest = async () => {
    if (!newTx.description || wallets.length === 0) return
    
    setAiLoading(true)
    try {
      const suggestion = await suggestTransactionDetails({
        transactionDescription: newTx.description,
        availableCategories: ['Groceries', 'Rent', 'Entertainment', 'Salary', 'Freelance', 'Utilities'],
        availableWallets: wallets.map(w => w.name)
      })

      const suggestedWallet = wallets.find(w => w.name === suggestion.suggestedWalletAllocations[0]?.walletName)
      if (suggestedWallet) {
        setNewTx(prev => ({ ...prev, walletId: suggestedWallet.id }))
        toast({
          title: "AI Suggested",
          description: `Automatically selected ${suggestedWallet.name} based on description.`
        })
      }
    } catch (error) {
      console.error(error)
    } finally {
      setAiLoading(false)
    }
  }

  const handleAdd = () => {
    if (!newTx.amount || !newTx.walletId) return

    onAddTransaction({
      type: newTx.type,
      amount: parseFloat(newTx.amount),
      description: newTx.description || 'Untitled Transaction',
      date: newTx.date,
      isRecurring: newTx.frequency !== 'one-time',
      frequency: newTx.frequency,
      walletAllocations: [{ walletId: newTx.walletId, amount: parseFloat(newTx.amount) }]
    })
    setIsAddOpen(false)
    setNewTx({
      type: 'expense',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      isRecurring: false,
      frequency: 'one-time',
      walletId: wallets[0]?.id || ''
    })
  }

  return (
    <div className="flex flex-col h-full animate-fade-in pt-12">
      <header className="px-6 pb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Activity</h1>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="icon" className="rounded-full bg-accent hover:bg-accent/90">
              <Plus size={24} />
            </Button>
          </DialogTrigger>
          <DialogContent className="apple-glass bg-black/80 text-white border-white/10 sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>New Transaction</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="flex bg-white/5 p-1 rounded-full">
                <button 
                  onClick={() => setNewTx({...newTx, type: 'income'})}
                  className={cn("flex-1 py-2 rounded-full text-sm font-medium transition-all", newTx.type === 'income' ? "bg-accent text-white" : "text-muted-foreground")}
                >Income</button>
                <button 
                  onClick={() => setNewTx({...newTx, type: 'expense'})}
                  className={cn("flex-1 py-2 rounded-full text-sm font-medium transition-all", newTx.type === 'expense' ? "bg-accent text-white" : "text-muted-foreground")}
                >Expense</button>
              </div>

              <div className="grid gap-2">
                <Label>Amount (€)</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={newTx.amount}
                  onChange={(e) => setNewTx({...newTx, amount: e.target.value})}
                  className="bg-white/5 border-white/10 text-2xl font-bold h-12"
                />
              </div>

              <div className="grid gap-2">
                <Label>Description</Label>
                <div className="flex gap-2">
                  <Input 
                    placeholder="What's this for?" 
                    value={newTx.description}
                    onChange={(e) => setNewTx({...newTx, description: e.target.value})}
                    onBlur={handleSuggest}
                    className="bg-white/5 border-white/10"
                  />
                  {aiLoading && <div className="animate-spin h-5 w-5 border-2 border-accent border-t-transparent rounded-full self-center" />}
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Wallet</Label>
                <Select value={newTx.walletId} onValueChange={(v) => setNewTx({...newTx, walletId: v})}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue placeholder="Select wallet" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    {wallets.map(w => (
                      <SelectItem key={w.id} value={w.id}>{w.name} (Balance: €{w.balance.toLocaleString()})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Date</Label>
                  <Input 
                    type="date" 
                    value={newTx.date}
                    onChange={(e) => setNewTx({...newTx, date: e.target.value})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Frequency</Label>
                  <Select value={newTx.frequency} onValueChange={(v: Frequency) => setNewTx({...newTx, frequency: v})}>
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-white/10 text-white">
                      <SelectItem value="one-time">One-time</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="biweekly">Bi-weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button onClick={handleAdd} className="mt-4 bg-accent text-white">Save Transaction</Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <main className="flex-1 overflow-y-auto px-6 pb-32 no-scrollbar">
        {transactions.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-muted-foreground text-center">
            <Search size={48} className="mb-4 opacity-10" />
            <p>No transactions recorded.<br/>Tap + to add your first income or expense.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Group by date simulation */}
            {transactions.slice().sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((tx) => {
              const wallet = wallets.find(w => w.id === tx.walletAllocations[0].walletId)
              return (
                <div key={tx.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full flex items-center justify-center bg-black/20 text-2xl">
                      {tx.type === 'income' ? '📈' : '📉'}
                    </div>
                    <div>
                      <h4 className="font-semibold">{tx.description}</h4>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Calendar size={12} /> {tx.date}</span>
                        {tx.isRecurring && <span className="flex items-center gap-1 text-accent"><Repeat size={12} /> {tx.frequency}</span>}
                        {wallet && <span className="bg-white/5 px-1.5 rounded">{wallet.name}</span>}
                      </div>
                    </div>
                  </div>
                  <p className={cn(
                    "font-bold text-lg",
                    tx.type === 'income' ? "text-emerald-400" : "text-white"
                  )}>
                    {tx.type === 'income' ? '+' : '-'}€{tx.amount.toLocaleString()}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ')
}
