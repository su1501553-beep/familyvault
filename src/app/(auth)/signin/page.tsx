'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2, LogIn, AlertCircle } from 'lucide-react'
import { cn } from '../../../lib/utils'

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
})
type FormData = z.infer<typeof schema>

export default function SignInPage() {
  const router = useRouter()
  const [showPw, setShowPw] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setStatus('loading')
    setErrorMsg('')
    try {
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to sign in.')
      router.replace('/dashboard')
    } catch (error) {
      setStatus('error')
      setErrorMsg(error instanceof Error ? error.message : 'Unable to sign in. Please try again.')
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="card shadow-xl">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h1>
          <p className="text-muted text-sm mt-1">Sign in to your FamilyVault account</p>
        </div>

        {status === 'error' && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 dark:text-red-400">{errorMsg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
            <input {...register('email')} type="email" placeholder="your@email.com" autoComplete="email"
              className={cn('input-field', errors.email && 'border-red-400 focus:ring-red-400')} />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
              <Link href="/forgot-password" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">Forgot password?</Link>
            </div>
            <div className="relative">
              <input {...register('password')} type={showPw ? 'text' : 'password'} placeholder="Your password" autoComplete="current-password"
                className={cn('input-field pr-11', errors.password && 'border-red-400 focus:ring-red-400')} />
              <button type="button" onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
          </div>
          <div className="flex items-center gap-2">
            <input {...register('remember')} type="checkbox" id="remember" className="rounded border-slate-300 text-primary-600" />
            <label htmlFor="remember" className="text-sm text-slate-600 dark:text-slate-400">Remember me</label>
          </div>
          <button type="submit" disabled={status === 'loading'} className="btn-primary w-full justify-center">
            {status === 'loading' ? <><Loader2 className="h-4 w-4 animate-spin" />Signing in...</> : <><LogIn className="h-4 w-4" />Sign In</>}
          </button>
        </form>

        <p className="text-center text-sm text-muted mt-6">
          Don't have an account?{' '}
          <Link href="/register" className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">Create one free</Link>
        </p>
      </div>
    </div>
  )
}
