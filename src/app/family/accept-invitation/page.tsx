
'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useLanguage } from '@/components/providers/LanguageProvider'
import TranslatedText from '@/components/providers/TranslatedText'

type PageStatus = 'idle' | 'success' | 'error' | 'info'

interface ApiResponse {
  success?: boolean
  message?: string
  error?: string
  code?: string
  familyId?: string
  familyName?: string
  role?: string
}

function AcceptInvitationContent() {
  const { translate } = useLanguage()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<PageStatus>('idle')
  const [requiresLogin, setRequiresLogin] = useState(false)
  const [alreadyOwner, setAlreadyOwner] = useState(false)

  async function acceptInvitation() {
    if (!token) {
      setMessage(translate('The invitation link is invalid because its token is missing.'))
      setStatus('error')
      return
    }

    setLoading(true)
    setMessage('')
    setStatus('idle')
    setRequiresLogin(false)
    setAlreadyOwner(false)

    try {
      const response = await fetch('/api/family/accept-invitation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      })

      const data: ApiResponse = await response.json().catch(() => ({}))

      // User must sign in before accepting
      if (response.status === 401 || data.code === 'UNAUTHORIZED') {
        setMessage(
          translate('Please sign in to your FamilyVault account, then reopen this invitation link.')
        )
        setRequiresLogin(true)
        setStatus('info')
        return
      }

      // The current user already owns this family
      if (data.code === 'ALREADY_FAMILY_OWNER') {
        setMessage(
          translate('You are already the owner of {family}. You do not need to accept this invitation.').replace('{family}', data.familyName || translate('this family'))
        )
        setAlreadyOwner(true)
        setStatus('info')
        return
      }

      // Invitation was already used or is no longer pending
      if (
        data.code === 'INVITATION_NOT_PENDING' ||
        data.code === 'INVITATION_ALREADY_PROCESSED'
      ) {
        setMessage(
          translate(data.error || 'This invitation has already been used.')
        )
        setStatus('error')
        return
      }

      // Invitation expired
      if (
        response.status === 410 ||
        data.code === 'INVITATION_EXPIRED'
      ) {
        setMessage(
          translate(data.error || 'This invitation has expired. Please ask the family owner for a new invitation.')
        )
        setStatus('error')
        return
      }

      // Other API errors
      if (!response.ok || !data.success) {
        throw new Error(
          translate(data.error || 'Unable to accept this invitation.')
        )
      }

      // Invitation accepted successfully
      setMessage(
        translate(data.message || 'You have successfully joined the family!')
      )
      setStatus('success')

      window.setTimeout(() => {
        window.location.assign('/dashboard/family')
      }, 2000)
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : translate('Something went wrong. Please try again.')
      )
      setStatus('error')
    } finally {
      setLoading(false)
    }
  }

  const messageStyles: Record<PageStatus, string> = {
    idle: '',
    success: 'bg-green-50 text-green-700 border border-green-200',
    error: 'bg-red-50 text-red-700 border border-red-200',
    info: 'bg-blue-50 text-blue-700 border border-blue-200',
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <div className="mb-5 text-5xl" aria-hidden="true">
          👨‍👩‍👧‍👦
        </div>

        <h1 className="text-2xl font-bold text-gray-900">
          {translate('Family Invitation')}
        </h1>

        <p className="mt-3 text-gray-600">
          {translate('You have been invited to join a FamilyVault family.')}
        </p>

        {!token ? (
          <div
            className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            role="alert"
          >
            <p className="font-semibold">{translate('Invalid invitation link')}</p>
            <p className="mt-1">
              {translate('The invitation token is missing. Please use the complete invitation link sent to your email.')}
            </p>
          </div>
        ) : (
          <>
            {status === 'idle' && (
              <button
                type="button"
                onClick={acceptInvitation}
                disabled={loading}
                className="mt-7 w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? translate('Processing invitation...') : translate('Accept Invitation')}
              </button>
            )}

            {status === 'success' && (
              <div className="mt-7 rounded-lg border border-green-200 bg-green-50 p-4">
                <div className="text-3xl" aria-hidden="true">
                  ✓
                </div>
                <p className="mt-2 font-semibold text-green-800">
                  {translate('Invitation Accepted')}
                </p>
                <p className="mt-2 text-sm text-green-700">
                  {message}
                </p>
                <p className="mt-2 text-xs text-green-600">
                  {translate('Redirecting to Family Space...')}
                </p>
              </div>
            )}

            {message && status !== 'success' && (
              <div
                className={`mt-6 rounded-lg p-4 text-sm ${messageStyles[status]}`}
                role="alert"
              >
                <p className="font-semibold">
                  {alreadyOwner
                    ? translate('You are already a family owner')
                    : requiresLogin
                      ? translate('Sign in required')
                      : translate('Invitation information')}
                </p>
                <p className="mt-2">{message}</p>
              </div>
            )}

            {requiresLogin && (
              <a
                href="/signin"
                className="mt-5 inline-flex w-full justify-center rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                {translate('Go to Sign In')}
              </a>
            )}

            {alreadyOwner && (
              <a
                href="/dashboard/family"
                className="mt-5 inline-flex w-full justify-center rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                {translate('Go to Family Space')}
              </a>
            )}

            {status === 'error' && (
              <button
                type="button"
                onClick={() => {
                  setMessage('')
                  setStatus('idle')
                }}
                className="mt-5 font-semibold text-blue-600 hover:underline"
              >
                {translate('Try Again')}
              </button>
            )}
          </>
        )}

        <p className="mt-8 text-xs text-gray-400">
          FamilyVault — Secure Family File Sharing
        </p>
      </div>
    </main>
  )
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50">
          <p className="text-sm text-gray-500">
            <TranslatedText text="Loading invitation..." />
          </p>
        </main>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  )
}
