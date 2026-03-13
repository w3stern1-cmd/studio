"use client"

import React, { useState, useMemo } from 'react'
import { Wallet, Transaction } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'
import { TrendingUp, TrendingDown, Wallet as WalletIcon, Calendar, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface InsightsPageProps {
  wallets: Wallet[]
  transactions: Transaction[]
  insightsResetDate?: string
}

type Period = 'all-time' | 'yearly' | 'monthly'

export const InsightsPage: React.FC<InsightsPageProps> = ({ wallets, transactions, insightsResetDate }) => {
  const [period, setPeriod] = useState<Period>('all-time')
  const [chartType, setChartType] = useState<'income' | 'expense'>('expense')

  // Calculate filtered data and stats based on the selected period and reset date
  const stats = useMemo(() => {
    const now = new Date()
    let startDate: Date | null = null

    if (period === 'yearly') {
      startDate = new Date(now.getFullYear(), 0, 1)
    } else if (period === 'monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    }

    // Secondary filtering based on the insights reset date
    const resetDateObj = insightsResetDate ? new Date(insightsResetDate) : null
    // Get only the YYYY-MM-DD part if we're comparing with transaction dates
    const resetDateStr = resetDateObj ? resetDateObj.toISOString().split('T')[0] : null

    const filteredTransactions = transactions.filter(t => {
      // Apply period filter
      const matchesPeriod = !startDate || new Date(t.date) >= startDate
      
      // Apply reset date filter (exclude transactions before the reset)
      const matchesReset = !resetDateStr || t.date >= resetDateStr

      return matchesPeriod && matchesReset
    })

    let totalIncome = 0
    let totalExpenses = 0
    const incomeByWallet: Record<string, number> = {}
    const expenseByWallet: Record<string, number> = {}

    // Initialize distributions
    wallets.forEach(w => {
      incomeByWallet[w.name] = 0
      expenseByWallet[w.name] = 0
    })

    filteredTransactions.forEach(t => {
      if (t.type === 'income') {
        totalIncome += t.amount
        t.walletAllocations.forEach(alloc => {
          const wallet = wallets.find(w => w.id === alloc.walletId)
          if (wallet) {
            incomeByWallet[wallet.name] = (incomeByWallet[wallet.name] || 0) + alloc.amount
          }
        })
      } else {
        totalExpenses += t.amount
        t.walletAllocations.forEach(alloc => {
          const wallet = wallets.find(w => w.id === alloc.walletId)
          if (wallet) {
            expenseByWallet[wallet.name] = (expenseByWallet[wallet.name] || 0) + alloc.amount
          }
        })
      }
    })

    const incomeDistribution = Object.entries(incomeByWallet).map(([name, amount]) => ({
      walletName: name,
      amount
    }))

    const expenseDistribution = Object.entries(expenseByWallet).map(([name, amount]) => ({
      walletName: name,
      amount
    }))

    // Basic insights logic
    const netChange = totalIncome - totalExpenses
    const keyTrends = []
    if (netChange > 0) keyTrends.push(`You have a positive net balance of €${netChange.toLocaleString()} for this period.`)
    else if (netChange < 0) keyTrends.push(`Your spending exceeds income by €${Math.abs(netChange).toLocaleString()} for this period.`)
    
    const topExpenseWallet = [...expenseDistribution].sort((a, b) => b.amount - a.amount)[0]
    if (topExpenseWallet && topExpenseWallet.amount > 0) {
      keyTrends.push(`Most of your expenses originated from the ${topExpenseWallet.walletName} wallet.`)
    }

    return {
      totalIncome,
      totalExpenses,
      netChange,
      incomeDistribution,
      expenseDistribution,
      keyTrends
    }
  }, [period, transactions, wallets, insightsResetDate])

  const pieData = useMemo(() => {
    return chartType === 'income' 
      ? stats.incomeDistribution.filter(d => d.amount > 0)
      : stats.expenseDistribution.filter(d => d.amount > 0)
  }, [stats, chartType])

  if (wallets.length === 0 && transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-12 text-center pt-24">
        <WalletIcon size={48} className="mb-4 opacity-20" />
        <p>Add some wallets and transactions to see your financial insights.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full animate-fade-in pt-12">
      <header className="px-6 pb-4 space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold tracking-tight">Insights</h1>
          <Calendar className="text-muted-foreground/40" size={20} />
        </div>
        
        <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)} className="w-full">
          <TabsList className="grid grid-cols-3 bg-white/5 border border-white/10 rounded-xl h-10 p-1">
            <TabsTrigger value="all-time" className="rounded-lg text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-accent">All Time</TabsTrigger>
            <TabsTrigger value="yearly" className="rounded-lg text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-accent">Year</TabsTrigger>
            <TabsTrigger value="monthly" className="rounded-lg text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-accent">Month</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <main className="flex-1 overflow-y-auto px-6 pb-32 space-y-6 no-scrollbar relative">
        {/* Summary Card */}
        <Card className="apple-glass bg-white/5 border-white/10">
          <CardHeader className="flex flex-row items-center gap-2 pb-2">
            <Info className="text-accent h-5 w-5" />
            <CardTitle className="text-lg">Financial Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/80">
              For this {period === 'all-time' ? 'all-time period' : period === 'yearly' ? 'year' : 'month'}, 
              your net change is <span className={cn("font-bold", stats.netChange >= 0 ? "text-emerald-400" : "text-rose-400")}>€{stats.netChange.toLocaleString()}</span>.
              {insightsResetDate && period === 'all-time' && (
                <span className="block mt-2 text-[10px] text-muted-foreground italic">
                  * Data tracked since reset on {new Date(insightsResetDate).toLocaleDateString()}
                </span>
              )}
            </p>
          </CardContent>
        </Card>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-white/5 border-white/5 rounded-2xl">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-emerald-400 mb-1">
                <TrendingUp size={14} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Income</span>
              </div>
              <p className="text-2xl font-bold tracking-tighter">€{stats.totalIncome.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/5 border-white/5 rounded-2xl">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-rose-400 mb-1">
                <TrendingDown size={14} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Expenses</span>
              </div>
              <p className="text-2xl font-bold tracking-tighter">€{stats.totalExpenses.toLocaleString()}</p>
            </CardContent>
          </Card>
        </div>

        {/* Pie Chart Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h2 className="text-lg font-semibold">Wallet Distribution</h2>
            <div className="flex bg-white/5 p-1 rounded-lg">
              <button 
                onClick={() => setChartType('income')}
                className={cn(
                  "px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-md transition-all",
                  chartType === 'income' ? "bg-emerald-500/20 text-emerald-400" : "text-muted-foreground"
                )}
              >Income</button>
              <button 
                onClick={() => setChartType('expense')}
                className={cn(
                  "px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-md transition-all",
                  chartType === 'expense' ? "bg-rose-500/20 text-rose-400" : "text-muted-foreground"
                )}
              >Expense</button>
            </div>
          </div>
          
          <Card className="bg-white/5 border-white/5 rounded-3xl overflow-hidden p-0">
            <div className="h-64 w-full flex items-center justify-center py-6">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="amount"
                      nameKey="walletName"
                    >
                      {pieData.map((entry, index) => {
                        const wallet = wallets.find(w => w.name === entry.walletName);
                        return <Cell key={`cell-${index}`} fill={wallet?.color || '#8884d8'} />
                      })}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1F1D2B', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                      itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-muted-foreground">
                  <p className="text-xs uppercase font-bold tracking-widest opacity-50">No data for this period</p>
                </div>
              )}
            </div>
            
            {pieData.length > 0 && (
              <div className="px-6 pb-6 grid grid-cols-2 gap-2">
                {pieData.map((entry, i) => {
                  const wallet = wallets.find(w => w.name === entry.walletName);
                  return (
                    <div key={i} className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: wallet?.color }} />
                      <span className="text-[10px] font-medium text-white/70 truncate">{entry.walletName}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Observations */}
        <Card className="bg-white/5 border-white/5 rounded-3xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Period Observations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.keyTrends.length > 0 ? stats.keyTrends.map((trend, i) => (
              <div key={i} className="flex gap-3 text-sm bg-white/5 p-3 rounded-2xl border border-white/5">
                <div className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                <p className="text-white/80">{trend}</p>
              </div>
            )) : (
              <p className="text-xs text-muted-foreground italic">No specific trends observed for this period.</p>
            )}
          </CardContent>
        </Card>

        {/* Bar Chart Section */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold px-1">Expense Breakdown</h2>
          <Card className="bg-white/5 border-white/5 rounded-3xl p-6">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.expenseDistribution}>
                  <XAxis dataKey="walletName" hide />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ backgroundColor: '#1F1D2B', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                  />
                  <Bar dataKey="amount" radius={[8, 8, 8, 8]}>
                    {stats.expenseDistribution.map((entry, index) => {
                      const wallet = wallets.find(w => w.name === entry.walletName);
                      return <Cell key={`cell-${index}`} fill={wallet?.color || '#2673DE'} />
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </main>
    </div>
  )
}
