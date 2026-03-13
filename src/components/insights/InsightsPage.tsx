"use client"

import React, { useState, useEffect, useMemo } from 'react'
import { Wallet, Transaction } from '@/lib/types'
import { summarizeFinancialActivity, SummarizeFinancialActivityOutput } from '@/ai/flows/summarize-financial-activity-flow'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'
import { Sparkles, TrendingUp, TrendingDown, Wallet as WalletIcon, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface InsightsPageProps {
  wallets: Wallet[]
  transactions: Transaction[]
}

type Period = 'all-time' | 'yearly' | 'monthly'

export const InsightsPage: React.FC<InsightsPageProps> = ({ wallets, transactions }) => {
  const [summary, setSummary] = useState<SummarizeFinancialActivityOutput | null>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<Period>('all-time')
  const [chartType, setChartType] = useState<'income' | 'expense'>('expense')

  // Calculate dynamic date range based on selected period
  const dateRange = useMemo(() => {
    const now = new Date()
    const endDate = now.toISOString().split('T')[0]
    let startDate = '1970-01-01'

    if (period === 'yearly') {
      startDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0]
    } else if (period === 'monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
    }

    return { startDate, endDate }
  }, [period])

  useEffect(() => {
    const fetchSummary = async () => {
      if (wallets.length === 0) {
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const result = await summarizeFinancialActivity({
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          wallets: wallets.map(w => ({
            id: w.id,
            name: w.name,
            balance: w.balance,
            goalAmount: w.goalAmount
          })),
          transactions: transactions.map(t => ({
            id: t.id,
            type: t.type,
            amount: t.amount,
            description: t.description,
            date: t.date,
            walletAllocations: t.walletAllocations
          }))
        })
        setSummary(result)
      } catch (error) {
        console.error("AI Insight Error:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchSummary()
  }, [wallets, transactions, dateRange])

  const pieData = useMemo(() => {
    if (!summary) return []
    return chartType === 'income' 
      ? summary.incomeDistributionByWallet.filter(d => d.amount > 0)
      : summary.expenseDistributionByWallet.filter(d => d.amount > 0)
  }, [summary, chartType])

  if (loading && !summary) {
    return (
      <div className="p-6 space-y-6 animate-fade-in pt-12">
        <Skeleton className="h-12 w-48 bg-white/5" />
        <Skeleton className="h-10 w-full bg-white/5 rounded-full" />
        <Skeleton className="h-40 w-full bg-white/5" />
        <Skeleton className="h-64 w-full bg-white/5" />
      </div>
    )
  }

  if (!summary && !loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-12 text-center pt-24">
        <WalletIcon size={48} className="mb-4 opacity-20" />
        <p>Add some wallets and transactions to see AI-powered financial insights.</p>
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
        {loading && (
          <div className="absolute inset-x-6 top-0 z-20 flex justify-center">
            <div className="bg-accent px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest animate-pulse shadow-lg">Updating...</div>
          </div>
        )}

        {/* AI Summary Card */}
        <Card className="apple-glass bg-accent/10 border-accent/20">
          <CardHeader className="flex flex-row items-center gap-2 pb-2">
            <Sparkles className="text-accent h-5 w-5" />
            <CardTitle className="text-lg">AI Financial Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/80">{summary?.summary}</p>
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
              <p className="text-2xl font-bold tracking-tighter">€{summary?.totalIncome.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/5 border-white/5 rounded-2xl">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-rose-400 mb-1">
                <TrendingDown size={14} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Expenses</span>
              </div>
              <p className="text-2xl font-bold tracking-tighter">€{summary?.totalExpenses.toLocaleString()}</p>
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

        {/* Trends */}
        <Card className="bg-white/5 border-white/5 rounded-3xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Key Observations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary?.keyTrends.map((trend, i) => (
              <div key={i} className="flex gap-3 text-sm bg-white/5 p-3 rounded-2xl border border-white/5">
                <div className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                <p className="text-white/80">{trend}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Bar Chart Section */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold px-1">Expense Breakdown</h2>
          <Card className="bg-white/5 border-white/5 rounded-3xl p-6">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary?.expenseDistributionByWallet}>
                  <XAxis dataKey="walletName" hide />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ backgroundColor: '#1F1D2B', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                  />
                  <Bar dataKey="amount" radius={[8, 8, 8, 8]}>
                    {summary?.expenseDistributionByWallet.map((entry, index) => {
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
