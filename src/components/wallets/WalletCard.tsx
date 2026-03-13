"use client"

import React from 'react'
import { Wallet } from '@/lib/types'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import * as Icons from 'lucide-react'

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
  
  // Dynamically resolve the icon from lucide-react if it's a built-in icon
  const IconComponent = wallet.iconType === 'emoji' ? null : (Icons as any)[wallet.icon] || Icons.Wallet
  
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
      {/* Background Icon/Emoji */}
      <div className={cn(
        "absolute top-0 right-0 p-8 select-none flex items-center justify-center",
        wallet.iconType === 'icon' && "grayscale"
      )}>
        {wallet.iconType === 'emoji' ? (
          <span className="text-5xl opacity-100 filter blur-[0.5px] leading-none">
            {wallet.icon}
          </span>
        ) : IconComponent ? (
          <IconComponent size={120} strokeWidth={1.5} className="filter blur-[1px] opacity-100 text-white/20" />
        ) : null}
      </div>

      <div className="p-8 h-full flex flex-col justify-between relative z-10">
        <div className="flex justify-between items-start">
          <div className="max-w-[85%]">
            <h3 className="text-[10px] font-black opacity-60 truncate tracking-[0.2em] uppercase mb-2">{wallet.name}</h3>
            <p className="text-xl font-bold tracking-tighter">
              €{wallet.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        {wallet.goalAmount && (
          <div className={cn("space-y-3 transition-all duration-500", isActive ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4")}>
            <div className="flex justify-between text-[10px] font-bold opacity-50 uppercase tracking-[0.1em]">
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
