"use client"

import React, { useState } from 'react'
import { useAuth } from '@/firebase'
import { initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Wallet as WalletIcon } from 'lucide-react'

export const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const auth = useAuth()

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault()
    if (isLogin) {
      initiateEmailSignIn(auth, email, password)
    } else {
      initiateEmailSignUp(auth, email, password)
    }
  }

  return (
    <div className="h-full flex items-center justify-center bg-[#1A1820] p-6 text-white">
      <div className="fixed inset-0 bg-gradient-to-br from-accent/20 to-transparent -z-10 opacity-30 blur-3xl" />
      
      <Card className="apple-glass bg-black/40 border-white/10 w-full max-w-sm shadow-2xl">
        <CardHeader className="text-center pb-8 pt-10">
          <div className="mx-auto h-16 w-16 bg-accent rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-accent/20">
            <WalletIcon size={32} className="text-white" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight text-white mb-2">Geldjes</CardTitle>
          <CardDescription className="text-white/50">
            {isLogin ? 'Welcome back to your finances' : 'Start your financial journey'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAuth} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Email</Label>
              <Input 
                type="email" 
                placeholder="name@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/5 border-white/10 h-12 rounded-xl focus:ring-accent text-white"
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold tracking-widest text-white/50">Password</Label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-white/5 border-white/10 h-12 rounded-xl focus:ring-accent text-white"
                required
              />
            </div>
            
            <Button type="submit" className="w-full h-12 rounded-xl bg-accent hover:bg-accent/90 text-white font-bold text-lg">
              {isLogin ? 'Sign In' : 'Create Account'}
            </Button>

            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="w-full text-center text-sm text-white/50 hover:text-white transition-colors mt-4"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
