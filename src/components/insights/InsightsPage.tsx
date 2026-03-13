"use client"

import React, { useState, useEffect } from 'react'
import { Wallet, Transaction } from '@/lib/types'
import { summarizeFinancialActivity, SummarizeFinancialActivityOutput } from '@/ai/flows/summarize-financial-activity-flow'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'
import { Sparkles, TrendingUp, TrendingDown, Wallet as WalletIcon } from 'lucide-react'

interface InsightsPageProps {
  wallets: Wallet[]
  transactions: Transaction[]
}

export const InsightsPage: React.FC<InsightsPageProps> = ({ wallets, transactions }) => {
  const [summary, setSummary] = useState<SummarizeFinancialActivityOutput | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSummary = async () => {
      if (wallets.length === 0) {
        setLoading(false)
        return
      }

      try {
        const result = await summarizeFinancialActivity({
          startDate: '2024-01-01', // Example dates
          endDate: '2024-12-31',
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
  }, [wallets, transactions])

  if (loading) {
    return (
      <div className="p-6 space-y-6 animate-fade-in pt-12">
        <Skeleton className="h-12 w-48 bg-white/5" />
        <Skeleton className="h-40 w-full bg-white/5" />
        <Skeleton className="h-64 w-full bg-white/5" />
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-12 text-center">
        <WalletIcon size={48} className="mb-4 opacity-20" />
        <p>Add some wallets and transactions to see AI-powered financial insights.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full animate-fade-in pt-12">
      <header className="px-6 pb-6">
        <h1 className="text-3xl font-bold tracking-tight">Insights</h1>
      </header>

      <main className="flex-1 overflow-y-auto px-6 pb-32 space-y-6 no-scrollbar">
        {/* AI Summary Card */}
        <Card className="apple-glass bg-accent/10 border-accent/20">
          <CardHeader className="flex flex-row items-center gap-2">
            <Sparkles className="text-accent h-5 w-5" />
            <CardTitle className="text-lg">AI Financial Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/80">{summary.summary}</p>
          </CardContent>
        </Card>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-white/5 border-white/5">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-emerald-400 mb-1">
                <TrendingUp size={16} />
                <span className="text-xs font-medium uppercase">Income</span>
              </div>
              <p className="text-2xl font-bold">€{summary.totalIncome.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/5 border-white/5">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-rose-400 mb-1">
                <TrendingDown size={16} />
                <span className="text-xs font-medium uppercase">Expenses</span>
              </div>
              <p className="text-2xl font-bold">€{summary.totalExpenses.toLocaleString()}</p>
            </CardContent>
          </Card>
        </div>

        {/* Trends */}
        <Card className="bg-white/5 border-white/5">
          <CardHeader>
            <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Key Observations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.keyTrends.map((trend, i) => (
              <div key={i} className="flex gap-3 text-sm">
                <div className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                <p>{trend}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Charts Section */}
        <div className="space-y-6">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold px-1">Expense Distribution</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.expenseDistributionByWallet}>
                  <XAxis dataKey="walletName" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1F1D2B', borderColor: '#333', color: '#fff' }}
                    itemStyle={{ color: '#8884d8' }}
                  />
                  <Bar dataKey="amount" fill="#2673DE" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold px-1">Goal Progress</h2>
            <div className="space-y-4">
              {summary.goalProgress.map((gp, i) => (
                <div key={i} className="bg-white/5 p-4 rounded-2xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">{gp.walletName}</span>
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded-full",
                      gp.status.toLowerCase().includes('track') ? "bg-emerald-500/10 text-emerald-400" : "bg-orange-500/10 text-orange-400"
                    )}>{gp.status}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>{gp.progressPercentage}% of €{gp.goalAmount.toLocaleString()}</span>
                    <span>€{gp.currentBalance.toLocaleString()}</span>
                  </div>
                  <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-accent transition-all" 
                      style={{ width: `${Math.min(gp.progressPercentage, 100)}%` }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
