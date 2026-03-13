"use client"

import React from 'react'
import { Wallet } from '@/lib/types'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

interface WalletCardProps {
  wallet: Wallet
  onClick?: () => void
  isCompact?: boolean
  isActive?: boolean
  index?: number
}

export const WalletCard: React.FC<WalletCardProps> = ({ 
  wallet, 
  onClick, 
  isCompact = false,
  isActive = false,
  index = 0
}) => {
  const progress = wallet.goalAmount ? (wallet.balance / wallet.goalAmount) * 100 : 0
  
  return (
    <div 
      onClick={onClick}
      className={cn(
        "relative rounded-[2rem] overflow-hidden transition-all duration-500 ease-out cursor-pointer wallet-card-shadow border border-white/10 shrink-0",
        isActive ? "z-30 -translate-y-4 scale-[1.02]" : "z-10",
        isCompact ? "h-32" : "h-52 w-full"
      )}
      style={{
        background: `linear-gradient(135deg, ${wallet.color}, ${adjustColor(wallet.color, -40)})`,
        marginTop: index === 0 ? 0 : '-110px',
        transform: isActive ? 'translateY(-20px) scale(1.02)' : 'translateY(0) scale(1)',
      }}
    >
      <div className="absolute top-0 right-0 p-6 opacity-50 select-none">
        <div className="text-7xl">{wallet.icon}</div>
      </div>

      <div className="p-6 h-full flex flex-col justify-between relative z-10">
        <div className="flex justify-between items-start">
          <div className="max-w-[70%]">
            <h3 className="text-lg font-semibold text-white/90 truncate tracking-tight uppercase text-xs opacity-70 mb-1">{wallet.name}</h3>
            <p className="text-3xl font-bold tracking-tight">
              €{wallet.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        {wallet.goalAmount && (
          <div className={cn("space-y-2 transition-opacity duration-300", isActive ? "opacity-100" : "opacity-0")}>
            <div className="flex justify-between text-[10px] font-bold text-white/60 uppercase tracking-widest">
              <span>Goal Progress</span>
              <span>€{wallet.balance.toLocaleString()} / €{wallet.goalAmount.toLocaleString()}</span>
            </div>
            <Progress value={Math.min(progress, 100)} className="h-1 bg-white/20" />
          </div>
        )}
      </div>
    </div>
  )
}

function adjustColor(color: string, amount: number) {
  const clamp = (val: number) => Math.min(Math.max(val, 0), 255)
  const hex = color.replace("#", "")
  if (!hex || hex.length !== 6) return color
  const num = parseInt(hex, 16)
  const r = clamp((num >> 16) + amount)
  const g = clamp(((num >> 8) & 0x00FF) + amount)
  const b = clamp((num & 0x0000FF) + amount)
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}
