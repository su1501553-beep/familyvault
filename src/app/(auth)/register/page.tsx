
'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'
import { cn } from '../../../lib/utils'
import { useLanguage } from '@/components/providers/LanguageProvider'
import GoogleAuthButton from '@/components/auth/GoogleAuthButton'

const passwordRules = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'An uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A number', test: (p: string) => /[0-9]/.test(p) },
]

function RegisterForm() {
  const { translate } = useLanguage()
  const schema = z.object({
    fullName: z.string().trim().min(2, translate('Full name must be at least 2 characters')).max(100),
    email: z.string().trim().email(translate('Please enter a valid email address')),
    password: z.string()
      .min(8, translate('Password must be at least 8 characters'))
      .regex(/[A-Z]/, translate('Must contain an uppercase letter'))
      .regex(/[0-9]/, translate('Must contain a number')),
    confirmPassword: z.string(),
    terms: z.boolean().refine(value => value, translate('You must accept the terms')),
  }).refine(data => data.password === data.confirmPassword, {
    message: translate('Passwords do not match'),
    path: ['confirmPassword'],
  })
  type FormData = z.infer<typeof schema>

  const searchParams = useSearchParams()
  const invitationToken = searchParams.get('invitationToken') || ''

  const [showPw, setShowPw] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [verificationEmailSent, setVerificationEmailSent] = useState(true)

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      terms: false,
    },
  })

  const password = watch('password')
  const googleError = searchParams.get('googleError')
  const googleErrorMessages: Record<string, string> = {
    cancelled: 'Google sign-up was cancelled.',
    not_configured: 'Google sign-in is not configured yet.',
    account_exists: 'A FamilyVault account already uses this email. Sign in with its existing method; Google was not linked.',
    invitation_email_mismatch: 'Use the Google account with the email address that received the family invitation.',
    invitation_invalid: 'This family invitation is invalid or no longer exists.',
    invitation_not_pending: 'This family invitation is no longer pending.',
    invitation_expired: 'This family invitation has expired. Ask the family member to send a new invitation.',
    email_not_verified: 'Google account has not verified its email address.',
    callback_failed: 'Google sign-up could not be completed. Please try again.',
  }

  const signInUrl = invitationToken
    ? `/signin?invitationToken=${encodeURIComponent(invitationToken)}&email=${encodeURIComponent(registeredEmail)}&verification=required`
    : `/signin?email=${encodeURIComponent(registeredEmail)}&verification=required`

  const verifyEmailUrl = invitationToken
    ? `/verify-email?email=${encodeURIComponent(registeredEmail)}&invitationToken=${encodeURIComponent(invitationToken)}`
    : `/verify-email?email=${encodeURIComponent(registeredEmail)}`

  const onSubmit = async (data: FormData) => {
    setStatus('loading')
    setErrorMsg('')

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.fullName,
          email: data.email,
          password: data.password,
          ...(invitationToken ? { invitationToken } : {}),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to create your account.')
      }

      setRegisteredEmail(data.email)
      setVerificationEmailSent(result.verificationEmailSent !== false)
      setStatus('success')
    } catch (error) {
      setStatus('error')
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Unable to create your account. Please try again.'
      )
    }
  }

  if (status === 'success') {
    return (
      <div className="w-full max-w-md">
        <div className="card shadow-xl text-center space-y-4">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>

          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {translate(verificationEmailSent ? 'Check Your Email' : 'Account created')}
          </h2>

          <p className="text-muted text-sm">
            {translate(verificationEmailSent
              ? 'Your account was created. Follow the verification link sent to {email} to activate your account.'
              : 'Your account was created, but the verification email could not be sent. You can request another verification email.')
              .replace('{email}', registeredEmail)}
          </p>

          {invitationToken && (
            <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 p-3 text-left">
              <p className="text-sm text-blue-800 dark:text-blue-300">
                {translate('You also have a family invitation. After verifying your email, return to your invitation, sign in, and accept it.')}
              </p>
            </div>
          )}

          <Link href={verifyEmailUrl} className="btn-primary w-full justify-center">
            {translate(verificationEmailSent ? 'Continue to Email Verification' : 'Request Verification Email')}
          </Link>
          <p className="text-sm text-muted">{translate('After verifying your email, sign in to your account.')}</p>
          <Link href={signInUrl} className="text-sm font-semibold text-primary-600 hover:underline">{translate('Go to Sign In')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="card shadow-xl">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('Create your account')}
          </h1>
          <p className="text-muted text-sm mt-1">
            {translate("Start organizing your family's digital world")}
          </p>
        </div>

        {invitationToken && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
            <p className="text-sm text-blue-800 dark:text-blue-300">
             {translate("You've been invited to join a FamilyVault family. Create your account using the email address that received the invitation.")}
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 dark:text-red-400">
              {translate(errorMsg)}
            </p>
          </div>
        )}

        {googleError && (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
            {translate(googleErrorMessages[googleError] ?? googleErrorMessages.callback_failed)}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {translate('Full Name')}
            </label>
            <input
              {...register('fullName')}
              id="fullName"
              type="text"
              placeholder={translate('Your full name')}
              required
              aria-invalid={Boolean(errors.fullName)}
              autoComplete="name"
              className={cn('input-field', errors.fullName && 'border-red-400 focus:ring-red-400')}
            />
            {errors.fullName && (
              <p className="text-xs text-red-500 mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="register-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {translate('Email Address')}
            </label>
            <input
              {...register('email')}
              id="register-email"
              type="email"
              placeholder={translate('your@email.com')}
              autoComplete="email"
              required
              aria-invalid={Boolean(errors.email)}
              className={cn('input-field', errors.email && 'border-red-400 focus:ring-red-400')}
            />
            {errors.email && (
              <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="register-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {translate('Password')}
            </label>
            <div className="relative">
              <input
                {...register('password')}
                id="register-password"
                type={showPw ? 'text' : 'password'}
                placeholder={translate('Create a strong password')}
                autoComplete="new-password"
                required
                aria-invalid={Boolean(errors.password)}
                className={cn('input-field pr-11', errors.password && 'border-red-400 focus:ring-red-400')}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                aria-label={translate(showPw ? 'Hide password' : 'Show password')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {password && (
              <div className="mt-2 space-y-1">
                {passwordRules.map(({ label, test }) => (
                  <div
                    key={label}
                    className={cn(
                      'flex items-center gap-1.5 text-xs',
                      test(password)
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-slate-400'
                    )}
                  >
                    <div
                      className={cn(
                        'w-3 h-3 rounded-full flex items-center justify-center',
                        test(password)
                          ? 'bg-green-500'
                          : 'bg-slate-200 dark:bg-slate-600'
                      )}
                    >
                      {test(password) && (
                        <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    {translate(label)}
                  </div>
                ))}
              </div>
            )}

            {errors.password && (
              <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {translate('Confirm Password')}
            </label>
            <div className="relative">
              <input
                {...register('confirmPassword')}
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                placeholder={translate('Repeat your password')}
                autoComplete="new-password"
                required
                aria-invalid={Boolean(errors.confirmPassword)}
                className={cn('input-field pr-11', errors.confirmPassword && 'border-red-400 focus:ring-red-400')}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                aria-label={translate(showConfirm ? 'Hide confirmation password' : 'Show confirmation password')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-red-500 mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <div className="flex items-start gap-2">
            <input
              {...register('terms')}
              type="checkbox"
              id="terms"
              className="mt-1 rounded border-slate-300 text-primary-600"
            />
            <label htmlFor="terms" className="text-xs text-slate-600 dark:text-slate-400">
              {translate('I agree to the')}{' '}
              <Link href="/terms" className="text-primary-600 hover:underline">
                {translate('Terms of Service')}
              </Link>
              {' '}{translate('and')}{' '}
              <Link href="/privacy" className="text-primary-600 hover:underline">
                {translate('Privacy Policy')}
              </Link>
            </label>
          </div>
          {errors.terms && (
            <p className="text-xs text-red-500">{errors.terms.message}</p>
          )}

          <button
            type="submit"
            disabled={status === 'loading'}
            className="btn-primary w-full justify-center"
          >
            {status === 'loading' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
              {translate('Creating account...')}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
              {translate('Create Account')}
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          <span className="text-xs text-slate-500">{translate('or')}</span>
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        </div>
        <GoogleAuthButton
          flow="signup"
          invitationToken={invitationToken || undefined}
          onClick={event => {
            if (!watch('terms')) {
              event.preventDefault()
              setError('terms', { type: 'manual', message: translate('You must accept the terms') })
            }
          }}
        />

        <p className="text-center text-sm text-muted mt-6">
          {translate('Already have an account?')}{' '}
          <Link
            href={signInUrl}
            className="text-primary-600 dark:text-primary-400 font-semibold hover:underline"
          >
            {translate('Sign In')}
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  const { translate } = useLanguage()
  return (
    <Suspense fallback={<div className="w-full max-w-md card">{translate('Loading registration...')}</div>}>
      <RegisterForm />
    </Suspense>
  )
}
