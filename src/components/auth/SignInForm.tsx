
'use client'
import { useLanguage } from '@/components/providers/LanguageProvider'
import TranslatedText from '@/components/providers/TranslatedText'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import GoogleAuthButton from '@/components/auth/GoogleAuthButton'

interface SignInFormProps {
  portal: 'user' | 'admin'
}

export default function SignInForm({ portal }: SignInFormProps) {
  const { translate } = useLanguage()

  const schema = z.object({
    email: z.string().trim().email(translate('Please enter a valid email address')),
    password: z.string().min(1, translate('Password is required')),
    remember: z.boolean().optional(),
  })

  type FormData = z.infer<typeof schema>

  const searchParams = useSearchParams()
  const googleError = searchParams.get('googleError')
  const googleMode = searchParams.get('google')
  const challengeFetchStarted = useRef(false)

  const invitationToken =
    portal === 'user'
      ? searchParams.get('invitationToken') || ''
      : ''
  const prefilledEmail = searchParams.get('email')?.trim() ?? ''
  const verificationRequired = searchParams.get('verification') === 'required'

  const isAdmin = portal === 'admin'

  const [showPw, setShowPw] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const [twoFactorRequired, setTwoFactorRequired] = useState(false)
  const [challengeToken, setChallengeToken] = useState('')
  const [verificationCode, setVerificationCode] = useState('')

  useEffect(() => {
    const errorMessages: Record<string, string> = {
      cancelled: 'Google sign-in was cancelled.',
      auth_required: 'Sign in again before linking a Google account.',
      not_configured: 'Google sign-in is not configured yet.',
      account_not_linked: 'This Google account is not linked to a FamilyVault account. Use your existing sign-in method.',
      account_exists: 'A FamilyVault account already uses this email. Sign in with its existing method; Google was not linked.',
      inactive_account: 'This FamilyVault account is inactive. Contact an administrator.',
      admin_account_required: 'This account does not have administrator access.',
      use_admin_signin: 'This is an administrator account. Please use the administrator sign-in page.',
      invitation_email_mismatch: 'Use the Google account with the email address that received the family invitation.',
      invitation_invalid: 'This family invitation is invalid or no longer exists.',
      invitation_not_pending: 'This family invitation is no longer pending.',
      invitation_expired: 'This family invitation has expired. Ask the family member to send a new invitation.',
      email_not_verified: 'Google account has not verified its email address.',
      callback_failed: 'Google sign-in could not be completed. Please try again.',
    }

    if (googleError) {
      setStatus('error')
      setErrorMsg(translate(errorMessages[googleError] ?? errorMessages.callback_failed))
      return
    }

    if (googleMode !== 'two-factor' || challengeFetchStarted.current) return
    challengeFetchStarted.current = true
    setStatus('loading')
    fetch('/api/auth/google/challenge', { method: 'POST', cache: 'no-store' })
      .then(async response => {
        const result = await response.json()
        if (!response.ok || !result.challengeToken) throw new Error('Google sign-in challenge is unavailable or expired.')
        setChallengeToken(result.challengeToken)
        setVerificationCode('')
        setTwoFactorRequired(true)
        setStatus('idle')
      })
      .catch(error => {
        setStatus('error')
        setErrorMsg(translate(error instanceof Error ? error.message : 'Google sign-in could not be completed. Please try again.'))
      })
  }, [googleError, googleMode, translate])

  const registerUrl = invitationToken
    ? `/register?invitationToken=${encodeURIComponent(invitationToken)}`
    : '/register'

  const destination = invitationToken
    ? `/family/accept-invitation?token=${encodeURIComponent(invitationToken)}`
    : isAdmin
      ? '/admin'
      : '/dashboard'

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: prefilledEmail, remember: false },
  })

  const onSubmit = async (data: FormData) => {
    setStatus('loading')
    setErrorMsg('')

    try {
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
        body: JSON.stringify({
          ...data,
          portal,
          ...(invitationToken ? { invitationToken } : {}),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to sign in.')
      }

      // Password accepted, but 2FA verification is required.
      if (result.requiresTwoFactor && result.challengeToken) {
        setChallengeToken(result.challengeToken)
        setVerificationCode('')
        setTwoFactorRequired(true)
        setStatus('idle')
        return
      }

      if (!result.success || !result.user?.id) {
        throw new Error('Sign-in was unsuccessful. Please try again.')
      }

      window.location.replace(destination)
    } catch (error) {
      setStatus('error')
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.'
      )
    }
  }

  const verifyTwoFactorLogin = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (!challengeToken || !verificationCode.trim()) {
      setStatus('error')
      setErrorMsg('Please enter your authentication code.')
      return
    }

    setStatus('loading')
    setErrorMsg('')

    try {
      const response = await fetch('/api/auth/signin/verify-2fa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
        body: JSON.stringify({
          challengeToken,
          code: verificationCode.trim(),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.error ?? 'Unable to verify your authentication code.'
        )
      }

      if (!result.success || !result.user?.id) {
        throw new Error('Verification failed. Please try again.')
      }

      window.location.replace(destination)
    } catch (error) {
      setStatus('error')
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Unable to verify your code. Please try again.'
      )
    }
  }

  const returnToSignIn = () => {
    setTwoFactorRequired(false)
    setChallengeToken('')
    setVerificationCode('')
    setErrorMsg('')
    setStatus('idle')
  }

  return (
    <div className="w-full max-w-md">
      <div className="card shadow-xl">

        {/* TWO-FACTOR VERIFICATION SCREEN */}
        {twoFactorRequired && (
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <ShieldCheck className="h-12 w-12 text-primary-600" />
            </div>

            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              <TranslatedText text="Two-factor verification" />
            </h1>

            <p className="text-muted text-sm mt-2 mb-6">
              <TranslatedText text="Enter the six-digit code from your authenticator app, or enter one of your recovery codes." />
            </p>

            {status === 'error' && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2 text-left">
                <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 dark:text-red-400">
                  <TranslatedText text={errorMsg} />
                </p>
              </div>
            )}

            <form onSubmit={verifyTwoFactorLogin} className="space-y-4">
              <div className="text-left">
                <label
                  htmlFor="verificationCode"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  <TranslatedText text="Authentication or recovery code" />
                </label>

                <input
                  id="verificationCode"
                  type="text"
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value)}
                  placeholder={translate('Enter your code')}
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  maxLength={100}
                  className="input-field"
                />
              </div>

              <button
                type="submit"
                disabled={status === 'loading' || !verificationCode.trim()}
                className="btn-primary w-full justify-center"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <TranslatedText text="Verifying..." />
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <TranslatedText text="Verify and Sign In" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={returnToSignIn}
                disabled={status === 'loading'}
                className="w-full text-sm text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50"
              >
               <TranslatedText text="Back to sign in" />
              </button>
            </form>
          </div>
        )}

        {/* NORMAL SIGN-IN SCREEN */}
        {!twoFactorRequired && (
          <>
            <div className="text-center mb-8">
              <div className="flex justify-center mb-3">
                {isAdmin ? (
                  <ShieldCheck className="h-10 w-10 text-primary-600" />
                ) : (
                  <LogIn className="h-10 w-10 text-primary-600" />
                )}
              </div>

              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {isAdmin
  ? <TranslatedText text="Administrator Sign In" />
  : <TranslatedText text="Welcome back" />}
              </h1>

              <p className="text-muted text-sm mt-1">
                {isAdmin
                  ? <TranslatedText text="Sign in to the FamilyVault administration portal" />
                  : <TranslatedText text="Sign in to your FamilyVault account" />}
              </p>
            </div>

            {invitationToken && (
              <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                 <TranslatedText text="Sign in using the email address that received your family invitation. After signing in, you can accept the invitation." />
                </p>
              </div>
            )}

            {!isAdmin && verificationRequired && (
              <div role="status" className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
                <p>{translate('Verify your email before signing in.')}</p>
                {prefilledEmail && <p className="mt-1 font-medium">{prefilledEmail}</p>}
                {prefilledEmail && (
                  <Link
                    href={invitationToken
                      ? `/verify-email?email=${encodeURIComponent(prefilledEmail)}&invitationToken=${encodeURIComponent(invitationToken)}`
                      : `/verify-email?email=${encodeURIComponent(prefilledEmail)}`}
                    className="mt-2 inline-block font-semibold underline"
                  >
                    {translate('Resend verification email')}
                  </Link>
                )}
              </div>
            )}

            {status === 'error' && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 dark:text-red-400">
                  <TranslatedText text={errorMsg} />
                </p>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                <TranslatedText text="Email Address"/>
                </label>

                <input
                  {...register('email')}
                  id="email"
                  type="email"
                  placeholder={translate('your@email.com')}
                  autoComplete="email"
                  required
                  aria-invalid={Boolean(errors.email)}
                  className={cn(
                    'input-field',
                    errors.email && 'border-red-400 focus:ring-red-400'
                  )}
                />

                {errors.email && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    <TranslatedText text="Password" />
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    <TranslatedText text="Forgot password?" />
                  </Link>
                </div>

                <div className="relative">
                  <input
                    {...register('password')}
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    placeholder={translate('Your password')}
                    autoComplete="current-password"
                    required
                    aria-invalid={Boolean(errors.password)}
                    className={cn(
                      'input-field pr-11',
                      errors.password && 'border-red-400 focus:ring-red-400'
                    )}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                   aria-label={showPw ? translate('Hide password') : translate('Show password')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showPw ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  {...register('remember')}
                  type="checkbox"
                  id="remember"
                  className="rounded border-slate-300 text-primary-600"
                />

                <label
                  htmlFor="remember"
                  className="text-sm text-slate-600 dark:text-slate-400"
                >
                  <TranslatedText text="Remember me" />
                </label>
              </div>

              <button
                type="submit"
                disabled={status === 'loading'}
                className="btn-primary w-full justify-center"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <TranslatedText text="Signing in..." />
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    <TranslatedText text="Sign In" />
                  </>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs text-slate-500"><TranslatedText text="or" /></span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
            <GoogleAuthButton
              flow="signin"
              portal={portal}
              invitationToken={invitationToken || undefined}
            />

            {isAdmin ? (
              <p className="text-center text-sm text-muted mt-6">
                <TranslatedText text="Not an administrator?"/>{' '}
                <Link
                  href="/signin"
                  className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">
                  <TranslatedText text="User sign in" />
                </Link>
              </p>
            ) : (
              <p className="text-center text-sm text-muted mt-6">
                <TranslatedText text="Don't have an account?" />{' '}
                <Link
                  href={registerUrl}
                  className="text-primary-600 dark:text-primary-400 font-semibold hover:underline"
                >
                  <TranslatedText text="Sign Up" />
                </Link>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
