"use client"

import React, { useState, useEffect } from 'react'
import { Wallet } from '@/lib/types'
import { WalletCard } from './WalletCard'
import { Button } from '@/components/ui/button'
import { 
  Plus, Settings2, Info, LogOut, Trash2, Moon, Sun, RotateCcw,
  CreditCard, Coins, Banknote, PiggyBank, ShoppingBag, 
  Heart, Home, Wallet as WalletIcon, Car, Plane, Coffee, 
  Utensils, Smartphone, Gift, Briefcase, Wrench, GraduationCap, 
  Music, Gamepad2, Ghost, Key, Laptop, Map, Mic, Palette, 
  Pill, Rocket, Sailboat, Scissors, Shield, Shirt, Smile, 
  Speaker, Ticket, Train, TreePine, Tv, Watch, Zap, Umbrella,
  Trophy, Target, Camera, Book, Bike, Beer, Apple, Wine,
  Smile as EmojiIcon, Shapes, ChevronUp, ChevronDown, Keyboard, Palette as PaletteIcon, History
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAuth } from '@/firebase'
import { signOut } from 'firebase/auth'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

interface WalletsPageProps {
  wallets: Wallet[]
  onAddWallet: (wallet: Partial<Wallet>) => void
  onDeleteWallet: (id: string) => void
  onResetWalletBalance?: (id: string) => void
  onReorderWallet?: (id: string, direction: 'forward' | 'backward') => void
  onDialogOpenChange?: (open: boolean) => void
  appBackgroundColor?: string
  onBackdropColorChange?: (color: string) => void
  appTextColor?: 'white' | 'black'
  onTextColorChange?: (color: 'white' | 'black') => void
  appAccentColor?: string
  onAccentColorChange?: (color: string) => void
  onResetInsights?: () => void
}

const AVAILABLE_ICONS = [
  { name: 'Wallet', icon: WalletIcon },
  { name: 'CreditCard', icon: CreditCard },
  { name: 'Coins', icon: Coins },
  { name: 'Banknote', icon: Banknote },
  { name: 'PiggyBank', icon: PiggyBank },
  { name: 'ShoppingBag', icon: ShoppingBag },
  { name: 'Heart', icon: Heart },
  { name: 'Home', icon: Home },
  { name: 'Car', icon: Car },
  { name: 'Plane', icon: Plane },
  { name: 'Coffee', icon: Coffee },
  { name: 'Utensils', icon: Utensils },
  { name: 'Smartphone', icon: Smartphone },
  { name: 'Gift', icon: Gift },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'Wrench', icon: Wrench },
  { name: 'GraduationCap', icon: GraduationCap },
  { name: 'Music', icon: Music },
  { name: 'Gamepad2', icon: Gamepad2 },
  { name: 'Ghost', icon: Ghost },
  { name: 'Key', icon: Key },
  { name: 'Laptop', icon: Laptop },
  { name: 'Map', icon: Map },
  { name: 'Mic', icon: Mic },
  { name: 'Palette', icon: Palette },
  { name: 'Pill', icon: Pill },
  { name: 'Rocket', icon: Rocket },
  { name: 'Sailboat', icon: Sailboat },
  { name: 'Scissors', icon: Scissors },
  { name: 'Shield', icon: Shield },
  { name: 'Shirt', icon: Shirt },
  { name: 'Smile', icon: Smile },
  { name: 'Speaker', icon: Speaker },
  { name: 'Ticket', icon: Ticket },
  { name: 'Train', icon: Train },
  { name: 'TreePine', icon: TreePine },
  { name: 'Tv', icon: Tv },
  { name: 'Watch', icon: Watch },
  { name: 'Zap', icon: Zap },
  { name: 'Umbrella', icon: Umbrella },
  { name: 'Trophy', icon: Trophy },
  { name: 'Target', icon: Target },
  { name: 'Camera', icon: Camera },
  { name: 'Book', icon: Book },
  { name: 'Bike', icon: Bike },
  { name: 'Beer', icon: Beer },
  { name: 'Apple', icon: Apple },
  { name: 'Wine', icon: Wine },
]

const COMMON_EMOJIS = [
  '💰', '🏦', '💹', '💎', '💵', '💳', '🏠', '🚗', '🍔', '✈️',
  '🛍️', '🎁', '📅', '💼', '💻', '🎮', '🎧', '⚽', '🏋️', '🧘',
  '🎨', '🎬', '🐶', '🐱', '🍕', '☕', '🍷', '🍺', '🏔️', '🏖️'
]

export const WalletsPage: React.FC<WalletsPageProps> = ({ 
  wallets, 
  onAddWallet, 
  onDeleteWallet,
  onResetWalletBalance,
  onReorderWallet,
  onDialogOpenChange,
  appBackgroundColor = '#26222B',
  onBackdropColorChange,
  appTextColor = 'white',
  onTextColorChange,
  appAccentColor = '#7E70CC',
  onAccentColorChange,
  onResetInsights
}) => {
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [activeWalletId, setActiveWalletId] = useState<string | null>(null)
  const auth = useAuth()
  const [newWallet, setNewWallet] = useState({
    name: '',
    goalAmount: '',
    color: '#7E70CC',
    icon: 'Wallet',
    iconType: 'icon' as 'icon' | 'emoji'
  })
  const [customEmoji, setCustomEmoji] = useState('')

  useEffect(() => {
    onDialogOpenChange?.(isAddOpen)
  }, [isAddOpen, onDialogOpenChange])

  const handleAdd = () => {
    const finalIcon = newWallet.iconType === 'emoji' && customEmoji ? customEmoji : newWallet.icon
    onAddWallet({
      ...newWallet,
      icon: finalIcon,
      balance: 0,
      goalAmount: newWallet.goalAmount ? parseFloat(newWallet.goalAmount) : undefined
    })
    setIsAddOpen(false)
    setNewWallet({ name: '', goalAmount: '', color: '#7E70CC', icon: 'Wallet', iconType: 'icon' })
    setCustomEmoji('')
  }

  const handleWalletClick = (id: string) => {
    setActiveWalletId(activeWalletId === id ? null : id)
  }

  const handleSignOut = () => {
    signOut(auth)
  }

  const handleDeleteActiveWallet = () => {
    if (activeWalletId) {
      onDeleteWallet(activeWalletId)
      setActiveWalletId(null)
    }
  }

  const handleResetActiveBalance = () => {
    if (activeWalletId && onResetWalletBalance) {
      onResetWalletBalance(activeWalletId)
    }
  }

  const handleReorder = (direction: 'forward' | 'backward') => {
    if (activeWalletId && onReorderWallet) {
      onReorderWallet(activeWalletId, direction)
    }
  }

  const activeWallet = wallets.find(w => w.id === activeWalletId)
  const activeIndex = wallets.findIndex(w => w.id === activeWalletId)

  return (
    <div className="flex flex-col h-full animate-fade-in relative">
      <header className="px-6 pt-12 pb-2 flex justify-between items-center z-20">
        <h1 className="text-3xl font-bold tracking-tight">Wallets</h1>
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full bg-white/5 hover:bg-white/10 transition-colors">
                <Settings2 size={20} />
              </Button>
            </PopoverTrigger>
            <PopoverContent 
              className="w-72 apple-glass bg-black/90 border-white/10 text-white p-4"
              onOpenAutoFocus={(e) => e.preventDefault()}
            >
              <ScrollArea className="max-h-[80vh]">
                <div className="space-y-6 pr-2">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-white/50">App Settings</h4>
                  
                  <div className="grid gap-2">
                    <Label className="text-xs font-medium text-white/70 flex items-center gap-2">
                      <PaletteIcon size={12} className="text-accent" /> Backdrop Color
                    </Label>
                    <div className="flex gap-2 items-center">
                      <input 
                        type="color" 
                        value={appBackgroundColor} 
                        onChange={(e) => onBackdropColorChange?.(e.target.value)}
                        className="h-10 w-full rounded-xl bg-transparent border-none cursor-pointer outline-none"
                      />
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => onBackdropColorChange?.('#26222B')}
                        className="text-[10px] uppercase font-bold text-accent hover:bg-accent/10"
                      >
                        Reset
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label className="text-xs font-medium text-white/70 flex items-center gap-2">
                      <PaletteIcon size={12} className="text-accent" /> Accent Color
                    </Label>
                    <div className="flex gap-2 items-center">
                      <input 
                        type="color" 
                        value={appAccentColor} 
                        onChange={(e) => onAccentColorChange?.(e.target.value)}
                        className="h-10 w-full rounded-xl bg-transparent border-none cursor-pointer outline-none"
                      />
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => onAccentColorChange?.('#7E70CC')}
                        className="text-[10px] uppercase font-bold text-accent hover:bg-accent/10"
                      >
                        Reset
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="grid gap-1">
                      <Label className="text-xs font-medium text-white/70">Text Color</Label>
                      <p className="text-[10px] text-white/40">{appTextColor === 'white' ? 'White Text' : 'Black Text'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sun size={14} className={appTextColor === 'black' ? "text-accent" : "text-white/20"} />
                      <Switch 
                        checked={appTextColor === 'black'} 
                        onCheckedChange={(checked) => onTextColorChange?.(checked ? 'black' : 'white')}
                      />
                      <Moon size={14} className={appTextColor === 'white' ? "text-accent" : "text-white/20"} />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-3">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={onResetInsights}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/5 border-white/10 hover:bg-white/10"
                    >
                      <History size={16} />
                      Reset Insights Tracker
                    </Button>
                    
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={handleSignOut}
                      className="w-full flex items-center justify-center gap-2 rounded-xl"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </Button>
                  </div>
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>

          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="icon" className="rounded-full bg-accent hover:bg-accent/90">
                <Plus size={24} />
              </Button>
            </DialogTrigger>
            <DialogContent className="apple-glass bg-black/80 text-white border-white/10 sm:max-w-[425px] max-h-[90vh] overflow-y-auto no-scrollbar">
              <DialogHeader>
                <DialogTitle>New Wallet</DialogTitle>
              </DialogHeader>
              <div className="grid gap-6 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name" className="text-xs uppercase font-bold tracking-widest text-white/50">Wallet Name</Label>
                  <Input 
                    id="name" 
                    placeholder="E.g. Savings, Rent" 
                    value={newWallet.name}
                    onChange={(e) => setNewWallet({...newWallet, name: e.target.value})}
                    className="bg-white/5 border-white/10 h-12 rounded-xl" 
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="goal" className="text-xs uppercase font-bold tracking-widest text-white/50">Goal Amount (€)</Label>
                  <Input 
                    id="goal" 
                    type="number" 
                    placeholder="Optional" 
                    value={newWallet.goalAmount}
                    onChange={(e) => setNewWallet({...newWallet, goalAmount: e.target.value})}
                    className="bg-white/5 border-white/10 h-12 rounded-xl" 
                  />
                </div>
                
                <div className="grid gap-4">
                  <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Choose Icon Style</Label>
                  <Tabs 
                    defaultValue="icon" 
                    className="w-full"
                    onValueChange={(v) => setNewWallet({...newWallet, iconType: v as 'icon' | 'emoji', icon: v === 'icon' ? 'Wallet' : '💰'})}
                  >
                    <TabsList className="grid grid-cols-2 bg-white/5 border border-white/10 h-10 p-1 mb-4">
                      <TabsTrigger value="icon" className="rounded-lg text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-accent flex items-center gap-2">
                        <Shapes size={14} /> Icons
                      </TabsTrigger>
                      <TabsTrigger value="emoji" className="rounded-lg text-[10px] uppercase font-bold tracking-widest data-[state=active]:bg-accent flex items-center gap-2">
                        <EmojiIcon size={14} /> Emojis
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="icon">
                      <ScrollArea className="h-48 rounded-xl bg-white/5 border border-white/10 p-4">
                        <div className="grid grid-cols-5 gap-3">
                          {AVAILABLE_ICONS.map((item) => (
                            <button
                              key={item.name}
                              type="button"
                              onClick={() => setNewWallet({...newWallet, icon: item.name})}
                              className={cn(
                                "flex items-center justify-center h-12 rounded-xl transition-all",
                                newWallet.icon === item.name ? "bg-accent text-white" : "bg-white/5 text-white/40 hover:bg-white/10"
                              )}
                              title={item.name}
                            >
                              <item.icon size={20} />
                            </button>
                          ))}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                    
                    <TabsContent value="emoji" className="space-y-4">
                      <div className="grid gap-2">
                        <Label className="text-[10px] uppercase font-bold tracking-widest text-white/40 flex items-center gap-1.5">
                          <Keyboard size={12} /> Custom Emoji
                        </Label>
                        <Input 
                          placeholder="Type an emoji..." 
                          value={customEmoji}
                          onChange={(e) => setCustomEmoji(e.target.value)}
                          className="bg-white/5 border-white/10 h-12 text-2xl text-center rounded-xl"
                        />
                      </div>
                      
                      <Label className="text-[10px] uppercase font-bold tracking-widest text-white/40">Quick Select</Label>
                      <ScrollArea className="h-32 rounded-xl bg-white/5 border border-white/10 p-4">
                        <div className="grid grid-cols-5 gap-3">
                          {COMMON_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setNewWallet({...newWallet, icon: emoji})
                                setCustomEmoji('')
                              }}
                              className={cn(
                                "flex items-center justify-center h-10 text-xl rounded-xl transition-all",
                                newWallet.icon === emoji && !customEmoji ? "bg-accent scale-110" : "bg-white/5 hover:bg-white/10"
                              )}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                </div>

                <div className="grid gap-2">
                  <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Card Color</Label>
                  <input 
                    type="color" 
                    value={newWallet.color}
                    onChange={(e) => setNewWallet({...newWallet, color: e.target.value})}
                    className="h-12 w-full rounded-xl bg-transparent border-none cursor-pointer" 
                  />
                </div>
                
                <Button onClick={handleAdd} className="mt-4 bg-accent text-white h-12 rounded-2xl font-bold">Create Wallet</Button>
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
          <div className="mt-8 animate-fade-in p-6 apple-glass rounded-[2rem] bg-white/5 border-white/5 space-y-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 text-accent mb-2">
                <span className="text-xs font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <Info size={14} /> Account Details
                </span>
              </div>
              <p className="text-sm opacity-60">{activeWallet?.name} is active.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="ghost" 
                className="h-12 rounded-2xl gap-2 font-bold bg-white/5 border border-white/10 text-white"
                disabled={activeIndex === wallets.length - 1}
                onClick={() => handleReorder('forward')}
              >
                <ChevronUp size={18} />
                Move Forward
              </Button>
              <Button 
                variant="ghost" 
                className="h-12 rounded-2xl gap-2 font-bold bg-white/5 border border-white/10 text-white"
                disabled={activeIndex === 0}
                onClick={() => handleReorder('backward')}
              >
                <ChevronDown size={18} />
                Move Backward
              </Button>
            </div>

            <Button 
              variant="outline" 
              className="w-full h-12 rounded-2xl gap-2 font-bold bg-white/5 border-white/10 text-white hover:bg-white/10"
              onClick={handleResetActiveBalance}
            >
              <RotateCcw size={18} />
              Reset Balance
            </Button>
            
            <Button 
              variant="destructive" 
              className="w-full h-12 rounded-2xl gap-2 font-bold"
              onClick={handleDeleteActiveWallet}
            >
              <Trash2 size={18} />
              Delete Wallet
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
