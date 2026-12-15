'use client'


import TranslatedText from '@/components/providers/TranslatedText'
import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Mail, ArrowLeft, CheckCircle } from 'lucide-react'
import { cn } from '../../../lib/utils'
import { useLanguage } from '@/components/providers/LanguageProvider'

const schema = z.object({ email: z.string().email('Please enter a valid email address') })
type FormData = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const { translate } = useLanguage()
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setStatus('loading')
    setErrorMsg('')
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(translate(result.error ?? 'Unable to request a password reset.'))
      setStatus('sent')
    } catch (error) {
      setStatus('error')
      setErrorMsg(error instanceof Error ? translate(error.message) : translate('Unable to request a password reset. Please try again.'))
    }
  }

  if (status === 'sent') {
    return (
      <div className="w-full max-w-md">
        <div className="card shadow-xl text-center space-y-5">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              <TranslatedText text="Check Your Email" />
            </h2>
            <p className="text-muted text-sm mt-2">
              <TranslatedText text="If an account exists for that address, we&apos;ve sent a password reset link. The link expires in 1 hour and can only be used once." />
            </p>
          </div>
          <Link href="/signin" className="btn-primary w-full justify-center text-sm">
            <ArrowLeft className="h-4 w-4" />
            <TranslatedText text="   Back to Sign In" />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="card shadow-xl">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Mail className="h-7 w-7 text-primary-600 dark:text-primary-400" />
          </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
  <TranslatedText text="Reset your password" />
</h1>
      <p className="text-muted text-sm mt-2">
  <TranslatedText text="Enter your email address and we'll send you a reset link." />
</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {status === 'error' && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{errorMsg}</p>}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"><TranslatedText text="Email Address" /></label>
            <input {...register('email')} type="email" placeholder="your@email.com" autoComplete="email"
              className={cn('input-field', errors.email && 'border-red-400 focus:ring-red-400')} />
            {errors.email && <p className="text-xs text-red-500 mt-1">{translate(errors.email.message || '')}</p>}
          </div>
          <button type="submit" disabled={status === 'loading'} className="btn-primary w-full justify-center">
            {status === 'loading'
  ? <><Loader2 className="h-4 w-4 animate-spin" /><TranslatedText text="Sending..." /></>
  : <><Mail className="h-4 w-4" /><TranslatedText text="Send Reset Link" /></>}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/signin" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
            <ArrowLeft className="h-4 w-4" />
           <TranslatedText text="Back to Sign In" />
          </Link>
        </div>
      </div>
    </div>
  )
}
