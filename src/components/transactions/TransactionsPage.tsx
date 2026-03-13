"use client"

import React, { useState, useEffect } from 'react'
import { Wallet, Transaction, TransactionType, Frequency } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Plus, Search, Calendar, Repeat, Trash2, TrendingUp, TrendingDown, Edit2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

interface TransactionsPageProps {
  wallets: Wallet[]
  transactions: Transaction[]
  onAddTransaction: (tx: Partial<Transaction>) => void
  onUpdateTransaction: (id: string, tx: Partial<Transaction>) => void
  onDeleteTransaction: (id: string) => void
  onDialogOpenChange?: (open: boolean) => void
}

export const TransactionsPage: React.FC<TransactionsPageProps> = ({ 
  wallets, 
  transactions, 
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onDialogOpenChange
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTxId, setEditingTxId] = useState<string | null>(null)
  const { toast } = useToast()
  
  const [formData, setFormData] = useState({
    type: 'expense' as TransactionType,
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    isRecurring: false,
    frequency: 'one-time' as Frequency,
  })

  const [allocations, setAllocations] = useState<{walletId: string, amount: string}[]>([])

  useEffect(() => {
    onDialogOpenChange?.(isDialogOpen)
  }, [isDialogOpen, onDialogOpenChange])

  // Initialize allocations with the first wallet if none exist when opening for new
  useEffect(() => {
    if (isDialogOpen && !editingTxId && allocations.length === 0 && wallets.length > 0) {
      setAllocations([{ walletId: wallets[0].id, amount: '' }])
    }
  }, [isDialogOpen, editingTxId, wallets])

  const addAllocationRow = () => {
    if (wallets.length === 0) return
    setAllocations([...allocations, { walletId: wallets[0].id, amount: '' }])
  }

  const removeAllocationRow = (index: number) => {
    setAllocations(allocations.filter((_, i) => i !== index))
  }

  const updateAllocation = (index: number, field: 'walletId' | 'amount', value: string) => {
    const next = [...allocations]
    next[index] = { ...next[index], [field]: value }
    setAllocations(next)
  }

  const totalAllocated = allocations.reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0)
  const txAmountNum = parseFloat(formData.amount) || 0

  const handleSave = () => {
    if (!formData.amount || allocations.length === 0) return
    
    if (Math.abs(totalAllocated - txAmountNum) > 0.01) {
      toast({
        variant: "destructive",
        title: "Allocation Mismatch",
        description: `Total allocated (€${totalAllocated}) must equal transaction amount (€${txAmountNum})`
      })
      return
    }

    const payload = {
      type: formData.type,
      amount: txAmountNum,
      description: formData.description || 'Untitled Transaction',
      date: formData.date,
      isRecurring: formData.frequency !== 'one-time',
      frequency: formData.frequency,
      walletAllocations: allocations.map(a => ({
        walletId: a.walletId,
        amount: parseFloat(a.amount)
      }))
    }

    if (editingTxId) {
      onUpdateTransaction(editingTxId, payload)
    } else {
      onAddTransaction(payload)
    }
    
    setIsDialogOpen(false)
    resetForm()
  }

  const handleEditClick = (tx: Transaction) => {
    setEditingTxId(tx.id)
    setFormData({
      type: tx.type,
      amount: tx.amount.toString(),
      description: tx.description,
      date: tx.date,
      isRecurring: tx.isRecurring,
      frequency: tx.frequency || 'one-time',
    })
    setAllocations(tx.walletAllocations.map(a => ({
      walletId: a.walletId,
      amount: a.amount.toString()
    })))
    setIsDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      type: 'expense',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      isRecurring: false,
      frequency: 'one-time',
    })
    setAllocations([])
    setEditingTxId(null)
  }

  return (
    <div className="flex flex-col h-full animate-fade-in pt-12">
      <header className="px-6 pb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Activity</h1>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open)
          if (!open) resetForm()
        }}>
          <DialogTrigger asChild>
            <Button size="icon" className="rounded-full bg-accent hover:bg-accent/90">
              <Plus size={24} />
            </Button>
          </DialogTrigger>
          <DialogContent className="apple-glass bg-black/80 text-white border-white/10 sm:max-w-[425px] max-h-[90vh] overflow-y-auto no-scrollbar">
            <DialogHeader>
              <DialogTitle>{editingTxId ? 'Edit Transaction' : 'New Transaction'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="flex bg-white/5 p-1 rounded-full">
                <button 
                  onClick={() => setFormData({...formData, type: 'income'})}
                  className={cn(
                    "flex-1 py-2 rounded-full text-sm font-medium transition-all", 
                    formData.type === 'income' ? "bg-emerald-500 text-white" : "text-muted-foreground"
                  )}
                >Income</button>
                <button 
                  onClick={() => setFormData({...formData, type: 'expense'})}
                  className={cn(
                    "flex-1 py-2 rounded-full text-sm font-medium transition-all", 
                    formData.type === 'expense' ? "bg-rose-500 text-white" : "text-muted-foreground"
                  )}
                >Expense</button>
              </div>

              <div className="grid gap-2">
                <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Transaction Amount</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  className="bg-white/5 border-white/10 text-3xl font-bold h-16 text-center"
                />
              </div>

              <div className="grid gap-2">
                <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Description</Label>
                <Input 
                  placeholder="What's this for?" 
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="bg-white/5 border-white/10"
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Wallet Allocation</Label>
                  <Button variant="ghost" size="sm" onClick={addAllocationRow} className="h-6 text-[10px] uppercase font-bold text-accent">
                    <Plus size={12} className="mr-1" /> Add Wallet
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {allocations.map((alloc, idx) => (
                    <div key={idx} className="flex gap-2 items-start bg-white/5 p-3 rounded-2xl border border-white/5">
                      <div className="flex-1 space-y-2">
                        <Select value={alloc.walletId} onValueChange={(v) => updateAllocation(idx, 'walletId', v)}>
                          <SelectTrigger className="bg-transparent border-none p-0 h-6 font-medium">
                            <SelectValue placeholder="Select wallet" />
                          </SelectTrigger>
                          <SelectContent className="bg-zinc-900 border-white/10 text-white">
                            {wallets.map(w => (
                              <SelectItem key={w.id} value={w.id}>{w.name} (Balance: €{w.balance.toLocaleString()})</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input 
                          type="number" 
                          placeholder="Amount" 
                          value={alloc.amount}
                          onChange={(e) => updateAllocation(idx, 'amount', e.target.value)}
                          className="bg-white/10 border-none h-8 text-sm"
                        />
                      </div>
                      {allocations.length > 1 && (
                        <Button variant="ghost" size="icon" onClick={() => removeAllocationRow(idx)} className="text-white/30 hover:text-rose-400">
                          <Trash2 size={16} />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                {formData.amount && (
                  <div className="flex justify-between items-center px-1 text-xs">
                    <span className="text-muted-foreground uppercase font-bold">Total Allocated:</span>
                    <span className={cn(
                      "font-bold",
                      Math.abs(totalAllocated - txAmountNum) < 0.01 ? "text-emerald-400" : "text-rose-400"
                    )}>
                      €{totalAllocated.toLocaleString()} / €{txAmountNum.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
                <div className="grid gap-2">
                  <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Date</Label>
                  <Input 
                    type="date" 
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="grid gap-2">
                  <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Frequency</Label>
                  <Select value={formData.frequency} onValueChange={(v: Frequency) => setFormData({...formData, frequency: v})}>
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

              <Button 
                onClick={handleSave} 
                className={cn(
                  "mt-2 text-white h-12 rounded-2xl font-bold transition-colors",
                  formData.type === 'income' ? "bg-emerald-600 hover:bg-emerald-500" : "bg-rose-600 hover:bg-rose-500"
                )}
              >
                {editingTxId ? 'Update Transaction' : 'Save Transaction'}
              </Button>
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
            {transactions.slice().sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((tx) => {
              return (
                <div key={tx.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full flex items-center justify-center bg-black/20 text-accent">
                      {tx.type === 'income' ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
                    </div>
                    <div>
                      <h4 className="font-semibold">{tx.description}</h4>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground uppercase font-bold mt-1">
                        <span className="flex items-center gap-1"><Calendar size={10} /> {tx.date}</span>
                        {tx.isRecurring && <span className="flex items-center gap-1 text-accent"><Repeat size={10} /> {tx.frequency}</span>}
                        <div className="flex gap-1">
                          <span className="bg-white/10 px-1.5 py-0.5 rounded text-[9px] text-white/60">
                            Wallet +{tx.walletAllocations.length}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className={cn(
                      "font-bold text-lg tabular-nums mr-2",
                      tx.type === 'income' ? "text-emerald-400" : "text-white/80"
                    )}>
                      {tx.type === 'income' ? '+' : '-'}€{tx.amount.toLocaleString()}
                    </p>
                    <div className="flex flex-col gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleEditClick(tx)}
                        className="h-8 w-8 text-white/20 hover:text-accent transition-colors"
                      >
                        <Edit2 size={14} />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => onDeleteTransaction(tx.id)}
                        className="h-8 w-8 text-white/20 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
