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
        "relative rounded-[2.5rem] overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer wallet-card-shadow border border-white/10 shrink-0",
        isActive ? "z-30 scale-[1.02]" : "z-10",
        isCompact ? "h-32" : "h-56 w-full"
      )}
      style={{
        background: `linear-gradient(135deg, ${wallet.color}, ${adjustColor(wallet.color, -40)})`,
        marginTop: index === 0 ? 0 : '-140px',
        transform: isActive ? 'translateY(-20px)' : 'translateY(0)',
      }}
    >
      {/* Emoji Background - Set to 100% opacity and Greyscale */}
      <div className="absolute top-0 right-0 p-8 opacity-100 select-none grayscale">
        <div className="text-8xl filter blur-[1px]">{wallet.icon}</div>
      </div>

      <div className="p-8 h-full flex flex-col justify-between relative z-10">
        <div className="flex justify-between items-start">
          <div className="max-w-[70%]">
            <h3 className="text-[10px] font-black text-white/60 truncate tracking-[0.2em] uppercase mb-2">{wallet.name}</h3>
            <p className="text-4xl font-bold tracking-tighter text-white">
              €{wallet.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        {wallet.goalAmount && (
          <div className={cn("space-y-3 transition-all duration-500", isActive ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4")}>
            <div className="flex justify-between text-[10px] font-bold text-white/50 uppercase tracking-[0.1em]">
              <span>Goal achieved</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={Math.min(progress, 100)} className="h-1.5 bg-white/10" />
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
