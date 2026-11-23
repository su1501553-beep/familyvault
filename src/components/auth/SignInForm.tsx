
'use client'

import { useState, type FormEvent } from 'react'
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

const schema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
})

type FormData = z.infer<typeof schema>

interface SignInFormProps {
  portal: 'user' | 'admin'
}

export default function SignInForm({ portal }: SignInFormProps) {
  const searchParams = useSearchParams()

  const invitationToken =
    portal === 'user'
      ? searchParams.get('invitationToken') || ''
      : ''

  const isAdmin = portal === 'admin'

  const [showPw, setShowPw] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const [twoFactorRequired, setTwoFactorRequired] = useState(false)
  const [challengeToken, setChallengeToken] = useState('')
  const [verificationCode, setVerificationCode] = useState('')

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
              Two-factor verification
            </h1>

            <p className="text-muted text-sm mt-2 mb-6">
              Enter the six-digit code from your authenticator app,
              or enter one of your recovery codes.
            </p>

            {status === 'error' && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2 text-left">
                <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 dark:text-red-400">
                  {errorMsg}
                </p>
              </div>
            )}

            <form onSubmit={verifyTwoFactorLogin} className="space-y-4">
              <div className="text-left">
                <label
                  htmlFor="verificationCode"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Authentication or recovery code
                </label>

                <input
                  id="verificationCode"
                  type="text"
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value)}
                  placeholder="Enter your code"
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
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Verify and Sign In
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={returnToSignIn}
                disabled={status === 'loading'}
                className="w-full text-sm text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50"
              >
                Back to sign in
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
                {isAdmin ? 'Administrator Sign In' : 'Welcome back'}
              </h1>

              <p className="text-muted text-sm mt-1">
                {isAdmin
                  ? 'Sign in to the FamilyVault administration portal'
                  : 'Sign in to your FamilyVault account'}
              </p>
            </div>

            {invitationToken && (
              <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  Sign in using the email address that received your family
                  invitation. After signing in, you can accept the invitation.
                </p>
              </div>
            )}

            {status === 'error' && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 dark:text-red-400">
                  {errorMsg}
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
                  Email Address
                </label>

                <input
                  {...register('email')}
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  autoComplete="email"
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
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <input
                    {...register('password')}
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    placeholder="Your password"
                    autoComplete="current-password"
                    className={cn(
                      'input-field pr-11',
                      errors.password && 'border-red-400 focus:ring-red-400'
                    )}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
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
                  Remember me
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
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    Sign In
                  </>
                )}
              </button>
            </form>

            {isAdmin ? (
              <p className="text-center text-sm text-muted mt-6">
                Not an administrator?{' '}
                <Link
                  href="/signin"
                  className="text-primary-600 dark:text-primary-400 font-semibold hover:underline"
                >
                  User sign in
                </Link>
              </p>
            ) : (
              <p className="text-center text-sm text-muted mt-6">
               Don&apos;t have an account?{' '}
                <Link
                  href={registerUrl}
                  className="text-primary-600 dark:text-primary-400 font-semibold hover:underline"
                >
                  Create one free
                </Link>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
