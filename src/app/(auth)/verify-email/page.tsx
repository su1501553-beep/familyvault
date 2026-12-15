'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MailCheck, ArrowLeft, RefreshCw, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'

export default function VerifyEmailPage() {
  const { translate } = useLanguage()
  const [email, setEmail] = useState('')
  const [invitationToken, setInvitationToken] = useState('')
  const [status, setStatus] = useState<'idle' | 'verifying' | 'verified' | 'error' | 'sending' | 'sent'>('idle')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')
    setEmail(params.get('email') ?? '')
    setInvitationToken(params.get('invitationToken') ?? '')
    if (!token) return

    let cancelled = false
    setStatus('verifying')
    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async response => {
        const result = await response.json()
        if (!response.ok) throw new Error(result.error ?? 'Unable to verify this email address.')
        if (!cancelled) setStatus('verified')
      })
      .catch(error => {
        if (!cancelled) {
          setStatus('error')
          setMessage(error instanceof Error ? error.message : 'Unable to verify this email address.')
        }
      })

    return () => { cancelled = true }
  }, [])

  const resendVerification = async () => {
    setStatus('sending')
    setMessage('')
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to resend the verification email.')
      setStatus('sent')
      setMessage(result.message)
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Unable to resend the verification email.')
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="card shadow-xl text-center space-y-6">
        <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto">
          {status === 'verified' ? <CheckCircle className="h-8 w-8 text-green-500" /> : <MailCheck className="h-8 w-8 text-primary-600 dark:text-primary-400" />}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate(status === 'verifying' ? 'Verifying your email...' : status === 'verified' ? 'Email Verified' : 'Verify Your Email')}
          </h1>
          <p className="text-muted text-sm mt-2">
            {status === 'verifying'
              ? translate('Please wait while we verify your address.')
              : status === 'verified'
                ? translate('Your email address is confirmed. You can now sign in to FamilyVault.')
                : translate('Use the link in your verification email to activate your FamilyVault account.')}
          </p>
        </div>
        {status === 'error' && (
          <div role="alert" className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 flex items-start gap-2 text-left">
            <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 dark:text-red-400">{translate(message)}</p>
          </div>
        )}
        {status === 'sent' && <p role="status" className="text-sm text-green-700 dark:text-green-400">{translate(message)}</p>}
        {status !== 'verified' && (
          <>
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 text-left space-y-2">
              <label htmlFor="verification-email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">{translate('Resend a verification link')}</label>
              <input
                id="verification-email"
                type="email"
                autoComplete="email"
                placeholder={translate('your@email.com')}
                value={email}
                onChange={event => setEmail(event.target.value)}
                className="input-field"
              />
            </div>
            <div className="space-y-3">
              <button onClick={resendVerification} disabled={status === 'sending' || !email} className="btn-secondary w-full justify-center text-sm">
                {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {status === 'sending' ? translate('Sending...') : translate('Resend Verification Email')}
              </button>
              <p className="text-xs text-muted">{translate('Check your spam folder if the message does not arrive.')}</p>
            </div>
          </>
        )}
        {status === 'verified' ? (
          <Link
            href={invitationToken
              ? `/signin?email=${encodeURIComponent(email)}&invitationToken=${encodeURIComponent(invitationToken)}`
              : `/signin?email=${encodeURIComponent(email)}`}
            className="btn-primary w-full justify-center"
          >
            {translate('Continue to Sign In')}
          </Link>
        ) : (
          <Link
            href={invitationToken
              ? `/signin?email=${encodeURIComponent(email)}&invitationToken=${encodeURIComponent(invitationToken)}&verification=required`
              : `/signin?email=${encodeURIComponent(email)}&verification=required`}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            {translate('Back to Sign In')}
          </Link>
        )}
      </div>
    </div>
  )
}
