"use client"

import React from 'react'
import { Wallet } from '@/lib/types'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

interface WalletCardProps {
  wallet: Wallet
  onClick?: () => void
  isCompact?: boolean
}

export const WalletCard: React.FC<WalletCardProps> = ({ wallet, onClick, isCompact = false }) => {
  const progress = wallet.goalAmount ? (wallet.balance / wallet.goalAmount) * 100 : 0
  
  return (
    <div 
      onClick={onClick}
      className={cn(
        "relative rounded-[2rem] overflow-hidden transition-all active:scale-95 cursor-pointer wallet-card-shadow border border-white/5",
        isCompact ? "h-32" : "aspect-[1.58/1] w-full"
      )}
      style={{
        background: `linear-gradient(135deg, ${wallet.color}, ${adjustColor(wallet.color, -30)})`
      }}
    >
      <div className="absolute top-0 right-0 p-8 opacity-20">
        <div className="text-6xl">{wallet.icon}</div>
      </div>

      <div className="p-6 h-full flex flex-col justify-between relative z-10">
        <div>
          <h3 className="text-xl font-semibold text-white/90 truncate pr-12">{wallet.name}</h3>
          <p className="text-4xl font-bold mt-2">
            €{wallet.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>

        {wallet.goalAmount && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-white/70 uppercase tracking-wider">
              <span>Goal Progress</span>
              <span>€{wallet.balance.toLocaleString()} / €{wallet.goalAmount.toLocaleString()}</span>
            </div>
            <Progress value={Math.min(progress, 100)} className="h-1.5 bg-white/20" />
          </div>
        )}
      </div>
    </div>
  )
}

function adjustColor(color: string, amount: number) {
  const clamp = (val: number) => Math.min(Math.max(val, 0), 255)
  const num = parseInt(color.replace("#", ""), 16)
  const r = clamp((num >> 16) + amount)
  const g = clamp(((num >> 8) & 0x00FF) + amount)
  const b = clamp((num & 0x0000FF) + amount)
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}
