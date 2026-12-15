'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2, Lock, CheckCircle, AlertCircle } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { useLanguage } from '@/components/providers/LanguageProvider'

const schema = z.object({
  password: z.string().min(8, 'At least 8 characters').regex(/[A-Z]/, 'Uppercase letter required').regex(/[0-9]/, 'Number required'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
type FormData = z.infer<typeof schema>

export default function ResetPasswordPage() {
  const { translate } = useLanguage()
  const [showPw, setShowPw] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setStatus('loading')
    setErrorMsg('')
    try {
      const token = new URLSearchParams(window.location.search).get('token')
      if (!token) throw new Error(translate('This password reset link is missing its token. Request a new link.'))
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: data.password }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(translate(result.error ?? 'Unable to reset your password.'))
      setStatus('success')
    } catch (error) {
      setStatus('error')
      setErrorMsg(error instanceof Error ? translate(error.message) : translate('Unable to reset your password. Please try again.'))
    }
  }

  if (status === 'success') {
    return (
      <div className="w-full max-w-md">
        <div className="card shadow-xl text-center space-y-5">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{translate('Password Updated')}</h2>
            <p className="text-muted text-sm mt-2">{translate('Your password has been successfully reset. You can now sign in with your new password.')}</p>
          </div>
          <Link href="/signin" className="btn-primary w-full justify-center">{translate('Sign In Now')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="card shadow-xl">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="h-7 w-7 text-primary-600 dark:text-primary-400" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{translate('Set new password')}</h1>
          <p className="text-muted text-sm mt-1">{translate('Choose a strong, unique password for your account.')}</p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {status === 'error' && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{errorMsg}</p>}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{translate('New Password')}</label>
            <div className="relative">
              <input {...register('password')} type={showPw ? 'text' : 'password'} placeholder={translate('New password')}
                className={cn('input-field pr-11', errors.password && 'border-red-400')} />
              <button type="button" onClick={() => setShowPw(!showPw)} aria-label={translate(showPw ? 'Hide password' : 'Show password')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{translate(errors.password.message || '')}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{translate('Confirm Password')}</label>
            <input {...register('confirmPassword')} type={showPw ? 'text' : 'password'} placeholder={translate('Confirm new password')}
              className={cn('input-field', errors.confirmPassword && 'border-red-400')} />
            {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{translate(errors.confirmPassword.message || '')}</p>}
          </div>
          <button type="submit" disabled={status === 'loading'} className="btn-primary w-full justify-center">
            {status === 'loading' ? <><Loader2 className="h-4 w-4 animate-spin" />{translate('Updating...')}</> : <><Lock className="h-4 w-4" />{translate('Update Password')}</>}
          </button>
        </form>
      </div>
    </div>
  )
}
