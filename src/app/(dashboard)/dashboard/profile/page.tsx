
'use client'
/* eslint-disable @next/next/no-img-element -- Dynamic avatar URLs, Google profile images, and generated QR data URLs are intentionally rendered with native img elements. */
import { useLanguage } from '@/components/providers/LanguageProvider'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  User,
  HardDrive,
  CheckCircle,
  Loader2,
  AlertCircle,
  Lock,
  Camera,
  Trash2,
  ShieldCheck,
  Copy,
  Link2,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  username: z.string().max(50).optional(),
})

type ProfileForm = z.infer<typeof profileSchema>

type Profile = {
  name: string
  email: string
  username: string | null
  avatarUrl: string | null
  role: string
  emailVerified: string | null
  googleSignInLinked: boolean
  storageQuota: string
  storageUsed: string
  createdAt?: string
  lastLoginAt?: string | null
}

type GoogleDriveConnection = {
  connected: boolean
  email: string | null
  pictureUrl: string | null
  connectedAt: string | null
  scopes: string[]
}

function formatBytes(bytes: string) {
  const value = Number(bytes)

  if (!Number.isFinite(value) || value <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  )

  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`
}

function notifyProfileUpdated(detail: {
  name?: string
  avatarUrl?: string | null
}) {
  window.dispatchEvent(
    new CustomEvent('familyvault:profile-updated', {
      detail,
    })
  )
}

export default function ProfilePage() {
  const { translate } = useLanguage()

  const [tab, setTab] = useState<'profile' | 'storage'>('profile')
  const [profile, setProfile] = useState<Profile | null>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [error, setError] = useState('')
  const [photoMessage, setPhotoMessage] = useState('')

  const [googleDrive, setGoogleDrive] =
    useState<GoogleDriveConnection | null>(null)

  const [googleDriveLoading, setGoogleDriveLoading] = useState(true)
  const [googleDriveDisconnecting, setGoogleDriveDisconnecting] =
    useState(false)
  const [googleDriveError, setGoogleDriveError] = useState('')
  const [googleAuthMessage, setGoogleAuthMessage] = useState('')
  const [googleAuthError, setGoogleAuthError] = useState('')

  // Two-factor authentication
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [twoFactorEnabledAt, setTwoFactorEnabledAt] =
    useState<string | null>(null)
  const [recoveryCodesRemaining, setRecoveryCodesRemaining] =
    useState(0)

  const [twoFactorLoading, setTwoFactorLoading] = useState(true)
  const [twoFactorSetupLoading, setTwoFactorSetupLoading] =
    useState(false)
  const [twoFactorVerifyLoading, setTwoFactorVerifyLoading] =
    useState(false)
  const [twoFactorDisableLoading, setTwoFactorDisableLoading] =
    useState(false)

  const [twoFactorQr, setTwoFactorQr] = useState('')
  const [twoFactorManualKey, setTwoFactorManualKey] = useState('')
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [twoFactorDisableCode, setTwoFactorDisableCode] = useState('')
  const [twoFactorRecoveryCodes, setTwoFactorRecoveryCodes] =
    useState<string[]>([])

  const [twoFactorMessage, setTwoFactorMessage] = useState('')
  const [twoFactorError, setTwoFactorError] = useState('')
  const [copiedItem, setCopiedItem] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      username: '',
    },
  })

  // Copy text with a fallback for browsers without Clipboard API support
  const copyToClipboard = async (
    text: string,
    itemName: string
  ) => {
    if (!text) {
      setTwoFactorError(translate('Nothing to copy.'))
      return
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
      } else {
        const textArea = document.createElement('textarea')

        textArea.value = text
        textArea.style.position = 'fixed'
        textArea.style.left = '-9999px'
        textArea.style.top = '0'
        textArea.style.opacity = '0'
        textArea.setAttribute('readonly', '')

        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        textArea.setSelectionRange(0, text.length)

        const copied = document.execCommand('copy')
        document.body.removeChild(textArea)

        if (!copied) {
          throw new Error(translate('Copy operation was not successful.'))
        }
      }

      setCopiedItem(itemName)
      setTwoFactorError('')

      window.setTimeout(() => {
        setCopiedItem(current =>
          current === itemName ? '' : current
        )
      }, 2000)
    } catch {
      setTwoFactorError(
        translate('Could not copy automatically. Please select and copy the text manually.')
      )
    }
  }

  // Load FamilyVault profile
  const loadProfile = useCallback(async () => {
    setError('')

    try {
      const response = await fetch('/api/profile', {
        cache: 'no-store',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? translate('Unable to load your profile.'))
      }

      if (!result.user) {
        throw new Error(translate('Profile information was not returned.'))
      }

      setProfile(result.user)

      reset({
        name: result.user.name,
        username: result.user.username ?? '',
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : translate('Unable to load your profile.')
      )
    } finally {
      setLoading(false)
    }
  }, [reset])

  // Load Google Drive connection status
  const loadGoogleDriveStatus = useCallback(async () => {
    setGoogleDriveLoading(true)
    setGoogleDriveError('')

    try {
      const response = await fetch(
        '/api/integrations/google-drive/status',
        { cache: 'no-store' }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.error ?? translate('Unable to check Google Drive connection.')
        )
      }

      setGoogleDrive(result)
    } catch (err) {
      setGoogleDriveError(
        err instanceof Error
          ? err.message
          : translate('Unable to check Google Drive connection.')
      )
    } finally {
      setGoogleDriveLoading(false)
    }
  }, [])

  // Load two-factor authentication status
  const loadTwoFactorStatus = useCallback(async () => {
    setTwoFactorLoading(true)
    setTwoFactorError('')

    try {
      const response = await fetch(
        '/api/profile/two-factor/status',
        { cache: 'no-store' }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.error ?? translate('Unable to load two-factor settings.')
        )
      }

      setTwoFactorEnabled(result.twoFactorEnabled)
      setTwoFactorEnabledAt(result.twoFactorEnabledAt)
      setRecoveryCodesRemaining(
        result.recoveryCodesRemaining ?? 0
      )
    } catch (err) {
      setTwoFactorError(
        err instanceof Error
          ? err.message
          : translate('Unable to load two-factor settings.')
      )
    } finally {
      setTwoFactorLoading(false)
    }
  }, [])

  // Load profile and two-factor status
  useEffect(() => {
    void loadProfile()
    void loadTwoFactorStatus()
  }, [loadProfile, loadTwoFactorStatus])

  // Handle Google OAuth redirect and initial status check
  useEffect(() => {
    void loadGoogleDriveStatus()

    const params = new URLSearchParams(window.location.search)
    const googleDriveResult = params.get('googleDrive')
    const googleLinked = params.get('googleLinked')
    const googleAuthErrorCode = params.get('googleError')

    if (googleDriveResult === 'connected') {
      void loadGoogleDriveStatus()
    } else if (googleDriveResult === 'error') {
      setGoogleDriveError(
        translate('Google Drive connection failed. Please try again.')
      )
    }

    if (googleLinked === 'success') {
      setGoogleAuthMessage(translate('Google sign-in has been linked to your FamilyVault account.'))
      void loadProfile()
    }
    if (googleAuthErrorCode) {
      const messages: Record<string, string> = {
        auth_required: 'Sign in again before linking a Google account.',
        existing_email_not_verified: 'Verify your FamilyVault email before linking Google.',
        link_email_mismatch: 'Use the Google account with the same verified email as your FamilyVault account.',
        google_account_linked_elsewhere: 'This Google account is already linked to another FamilyVault account.',
        cancelled: 'Google account linking was cancelled.',
        not_configured: 'Google sign-in is not configured yet.',
        callback_failed: 'Google account linking could not be completed. Please try again.',
      }
      setGoogleAuthError(translate(messages[googleAuthErrorCode] ?? messages.callback_failed))
    }

    if (googleDriveResult || googleLinked || googleAuthErrorCode) {
      window.history.replaceState(
        {},
        '',
        window.location.pathname
      )
    }
  }, [loadGoogleDriveStatus, loadProfile, translate])

  // Upload profile photo
  const uploadPhoto = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (!allowedTypes.includes(file.type)) {
      setError(translate('Choose a JPG, PNG, or WebP image.'))
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(translate('Your profile photo must be smaller than 5 MB.'))
      return
    }

    setUploading(true)
    setError('')
    setPhotoMessage('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? translate('Photo upload failed.'))
      }

      setProfile(current =>
        current
          ? { ...current, avatarUrl: result.avatarUrl }
          : current
      )

      notifyProfileUpdated({
        avatarUrl: result.avatarUrl,
      })

      setPhotoMessage(translate('Profile photo updated successfully.'))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : translate('Could not upload your photo.')
      )
    } finally {
      setUploading(false)
    }
  }

  // Remove profile photo
  const removePhoto = async () => {
    if (
      !window.confirm(
        translate('Are you sure you want to remove your profile photo?')
      )
    ) {
      return
    }

    setRemoving(true)
    setError('')
    setPhotoMessage('')

    try {
      const response = await fetch('/api/profile/avatar', {
        method: 'DELETE',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? translate('Could not remove your photo.'))
      }

      setProfile(current =>
        current
          ? { ...current, avatarUrl: null }
          : current
      )

      notifyProfileUpdated({
        avatarUrl: null,
      })

      setPhotoMessage(translate('Profile photo removed.'))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : translate('Could not remove your photo.')
      )
    } finally {
      setRemoving(false)
    }
  }

  // Save profile information
  const saveProfile = async (data: ProfileForm) => {
    setSaving(true)
    setSaved(false)
    setError('')

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name.trim(),
          username: data.username?.trim() || undefined,
        }),
      })

      const responseText = await response.text()

      let result: any

      try {
        result = responseText ? JSON.parse(responseText) : {}
      } catch {
        throw new Error(
          translate(`Server returned an invalid response (HTTP ${response.status}). Check your API route and server logs.`)
        )
      }

      if (!response.ok) {
        throw new Error(
          result.error ||
            translate(`Unable to save profile (HTTP ${response.status}).`)
        )
      }

      if (!result.user) {
        throw new Error(translate('Profile was not returned by the server.'))
      }

      setProfile(current =>
        current ? { ...current, ...result.user } : current
      )

      reset({
        name: result.user.name,
        username: result.user.username ?? '',
      })

      notifyProfileUpdated({
        name: result.user.name,
      })

      setSaved(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : translate('Unable to save your profile.')
      )
    } finally {
      setSaving(false)
    }
  }

  // Disconnect Google Drive
  const disconnectGoogleDrive = async () => {
    if (
      !window.confirm(
        translate('Are you sure you want to disconnect your Google Drive account?')
      )
    ) {
      return
    }

    setGoogleDriveDisconnecting(true)
    setGoogleDriveError('')

    try {
      const response = await fetch(
        '/api/integrations/google-drive/disconnect',
        {
          method: 'POST',
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          translate(result.error ?? 'Unable to disconnect Google Drive.')
        )
      }

      setGoogleDrive({
        connected: false,
        email: null,
        pictureUrl: null,
        connectedAt: null,
        scopes: [],
      })
    } catch (err) {
      setGoogleDriveError(
        err instanceof Error
          ? err.message
          : translate('Unable to disconnect Google Drive.')
      )
    } finally {
      setGoogleDriveDisconnecting(false)
    }
  }

  // Start two-factor authentication setup
  const startTwoFactorSetup = async () => {
    setTwoFactorSetupLoading(true)
    setTwoFactorError('')
    setTwoFactorMessage('')
    setTwoFactorRecoveryCodes([])
    setCopiedItem('')

    try {
      const response = await fetch(
        '/api/profile/two-factor/setup',
        {
          method: 'POST',
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          translate(result.error ?? 'Unable to start setup.')
        )
      }

      setTwoFactorQr(result.qrCodeDataUrl)
      setTwoFactorManualKey(result.manualEntryKey ?? '')
      setTwoFactorCode('')

      setTwoFactorMessage(
        translate('Scan the QR code or enter the setup key manually in your authenticator app.')
      )
    } catch (err) {
      setTwoFactorError(
        err instanceof Error
          ? err.message
          : translate('Unable to start setup.')
      )
    } finally {
      setTwoFactorSetupLoading(false)
    }
  }

  // Verify and enable two-factor authentication
  const verifyTwoFactorSetup = async () => {
    if (!/^\d{6}$/.test(twoFactorCode)) {
      setTwoFactorError(translate('Enter a valid six-digit code.'))
      return
    }

    setTwoFactorVerifyLoading(true)
    setTwoFactorError('')
    setTwoFactorMessage('')

    try {
      const response = await fetch(
        '/api/profile/two-factor/verify',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code: twoFactorCode,
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          translate(result.error ?? 'Verification failed.')
        )
      }

      setTwoFactorRecoveryCodes(result.recoveryCodes ?? [])
      setTwoFactorQr('')
      setTwoFactorManualKey('')
      setTwoFactorCode('')
      setCopiedItem('')

      setTwoFactorMessage(
        translate('Two-factor authentication enabled successfully!')
      )

      await loadTwoFactorStatus()
    } catch (err) {
      setTwoFactorError(
        err instanceof Error
          ? err.message
          : translate('Verification failed.')
      )
    } finally {
      setTwoFactorVerifyLoading(false)
    }
  }

  // Disable two-factor authentication
  const disableTwoFactor = async () => {
    if (!twoFactorDisableCode.trim()) {
      setTwoFactorError(
        translate('Enter your authenticator or recovery code.')
      )
      return
    }

    if (
      !window.confirm(
        translate('Are you sure you want to disable two-factor authentication?')
      )
    ) {
      return
    }

    setTwoFactorDisableLoading(true)
    setTwoFactorError('')
    setTwoFactorMessage('')

    try {
      const response = await fetch(
        '/api/profile/two-factor/disable',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code: twoFactorDisableCode.trim(),
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          translate(result.error ?? 'Unable to disable 2FA.')
        )
      }

      setTwoFactorDisableCode('')
      setTwoFactorRecoveryCodes([])
      setTwoFactorQr('')
      setTwoFactorManualKey('')
      setCopiedItem('')

      setTwoFactorMessage(
        translate('Two-factor authentication disabled successfully.')
      )

      await loadTwoFactorStatus()
    } catch (err) {
      setTwoFactorError(
        err instanceof Error
          ? err.message
          : translate('Unable to disable 2FA.')
      )
    } finally {
      setTwoFactorDisableLoading(false)
    }
  }

  // Storage calculations
  const storageUsed = Number(profile?.storageUsed ?? 0)
  const storageQuota = Number(profile?.storageQuota ?? 0)

  const storagePercent = storageQuota
    ? Math.min(
        100,
        Math.round((storageUsed / storageQuota) * 100)
      )
    : 0

  const initials =
    profile?.name
      ?.split(/\s+/)
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || ''

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        {translate('Profile & Settings')}
      </h1>

      {error && (
        <div
          role="alert"
          className="card flex items-start gap-2 border-red-200 dark:border-red-800"
        >
          <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
          <p className="text-sm text-red-700 dark:text-red-400">
            {translate(error)}
          </p>
        </div>
      )}

      {photoMessage && (
        <div
          role="status"
          className="text-sm text-green-600 dark:text-green-400"
        >
          {translate(photoMessage)}
        </div>
      )}

      {/* Profile Summary */}
      <div className="card flex items-center gap-4">
        <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-primary-400 to-navy-600 flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
          {profile?.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          ) : (
            initials || <User className="h-7 w-7" />
          )}
        </div>

        <div className="min-w-0">
          <p className="font-bold text-slate-900 dark:text-white">
            {profile?.name ?? (loading ? 'Loading profile…' : '')}
          </p>

          <p className="text-sm text-muted truncate">
            {profile?.email}
          </p>

          {profile && (
            <p className="text-xs text-muted mt-1">
              {profile.role.replace('_', ' ')}
            </p>
          )}

          {profile?.emailVerified && (
            <div className="flex items-center gap-1.5 mt-1">
              <CheckCircle className="h-3.5 w-3.5 text-green-500" />
              <span className="text-xs text-green-600 dark:text-green-400">
                {translate('Email verified')}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
        {[
          { id: 'profile', label: 'Profile' },
          { id: 'storage', label: 'Storage' },
        ].map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              setTab(
                item.id === 'profile' ? 'profile' : 'storage'
              )
            }
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              tab === item.id
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-muted hover:text-slate-700 dark:hover:text-slate-300'
            )}
          >
            {translate(item.label)}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <>
          {/* Two-Factor Authentication */}
          <div className="card overflow-hidden space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-green-600/20 flex items-center justify-center">
                <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                  {translate('Two-Factor Authentication')}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {translate('Add another layer of security to your account.')}
                </p>
              </div>

              {!twoFactorLoading && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full shrink-0',
                    twoFactorEnabled
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      twoFactorEnabled ? 'bg-green-500' : 'bg-slate-400'
                    )}
                  />
                  {translate(twoFactorEnabled ? 'Enabled' : 'Disabled')}
                </span>
              )}
            </div>

            <div className="border-t border-slate-100 dark:border-slate-700" />

            {twoFactorLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted py-3">
                <Loader2 className="h-4 w-4 animate-spin" />
                {translate('Checking security settings...')}
              </div>
            ) : (
              <>
                {twoFactorEnabled ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400 mt-0.5" />
                        <div>
                          <p className="font-semibold text-sm text-green-800 dark:text-green-300">
                            {translate('Your account is protected')}
                          </p>
                          <p className="text-xs text-green-700 dark:text-green-400 mt-1">
                            {translate("You'll need an authenticator code when signing in.")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {twoFactorEnabledAt && (
                      <p className="text-xs text-muted">
                        {translate('Enabled on')}{' '}
                        {new Date(twoFactorEnabledAt).toLocaleDateString()}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-white">
                          {translate('Recovery codes')}
                        </p>
                        <p className="text-xs text-muted mt-1">
                          {translate('Available backup codes')}
                        </p>
                      </div>
                      <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                        {recoveryCodesRemaining}
                      </span>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-700 pt-4 space-y-3">
                      <div>
                        <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                          {translate('Disable two-factor authentication')}
                        </h3>
                        <p className="text-xs text-muted mt-1">
                          {translate('Enter an authenticator code or an unused recovery code to confirm.')}
                        </p>
                      </div>

                      <input
                        type="text"
                        value={twoFactorDisableCode}
                        onChange={event =>
                          setTwoFactorDisableCode(event.target.value)
                        }
                       placeholder={translate('Authenticator or recovery code')}
                        autoComplete="one-time-code"
                        maxLength={50}
                        className="input-field"
                      />

                      <button
                        type="button"
                        onClick={() => void disableTwoFactor()}
                        disabled={
                          twoFactorDisableLoading ||
                          !twoFactorDisableCode.trim()
                        }
                        className="flex items-center justify-center gap-2 w-full rounded-xl border border-red-200 dark:border-red-900 px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 transition-colors"
                      >
                        {twoFactorDisableLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {translate('Disabling...')}
                          </>
                        ) : (
                          <>
                            <Lock className="h-4 w-4" />
                            {translate('Disable Two-Factor Authentication')}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {!twoFactorQr ? (
                      <>
                        <div className="space-y-2">
                          <p className="text-sm text-slate-700 dark:text-slate-300">
                            {translate('Protect your FamilyVault account with a six-digit verification code from an authenticator app.')}
                          </p>
                          <p className="text-xs text-muted">
                            {translate('Compatible with Google Authenticator, Microsoft Authenticator, and Authy.')}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void startTwoFactorSetup()}
                          disabled={twoFactorSetupLoading}
                          className="btn-primary flex items-center justify-center gap-2 w-full text-sm py-3 rounded-xl"
                        >
                          {twoFactorSetupLoading ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              {translate('Preparing secure setup...')}
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-4 w-4" />
                              {translate('Enable Two-Factor Authentication')}
                            </>
                          )}
                        </button>
                      </>
                    ) : (
                      <div className="space-y-5">
                        {/* QR Code */}
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-5 text-center space-y-3">
                          <div className="mx-auto h-10 w-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                            <ShieldCheck className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                          </div>

                          <div>
                            <h3 className="font-bold text-slate-900 dark:text-white">
                              {translate('Connect your authenticator app')}
                            </h3>
                            <p className="text-xs text-muted mt-1">
                              {translate('Open your app and scan this QR code.')}
                            </p>
                          </div>

                          <div className="inline-flex rounded-2xl bg-white p-3 shadow-sm border border-slate-200">
                            <img
                              src={twoFactorQr}
                              alt="Authenticator setup QR code"
                              className="w-52 h-52 max-w-full object-contain"
                            />
                          </div>

                          <p className="text-xs text-muted">
                            {translate('Google Authenticator · Microsoft Authenticator · Authy')}
                          </p>
                        </div>

                        {/* Manual Setup Key */}
                        {twoFactorManualKey && (
                          <div className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/20 p-4 space-y-3">
                            <div className="flex items-center gap-2">
                              <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                              <h3 className="font-semibold text-sm text-blue-900 dark:text-blue-200">
                                {translate('Set up manually')}
                              </h3>
                            </div>

                            <p className="text-xs text-blue-800 dark:text-blue-300">
                              {translate("Can't scan the QR code? Choose the manual setup option in your authenticator app.")}
                            </p>

                            <div className="space-y-1">
                              <label className="text-xs font-medium text-muted">
                                {translate('Account')}
                              </label>
                              <p className="text-sm font-medium text-slate-800 dark:text-white break-all">
                                {profile?.email}
                              </p>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-medium text-muted">
                                {translate('Setup key')}
                              </label>

                              <div className="flex items-stretch gap-2">
                                <code className="flex-1 min-w-0 break-all rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {twoFactorManualKey}
                                </code>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void copyToClipboard(
                                      twoFactorManualKey,
                                      'setup-key'
                                    )
                                  }
                                  className="shrink-0 self-stretch min-w-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex flex-col items-center justify-center gap-1 px-2"
                                  title={translate('Copy setup key')}
                                  aria-label={translate('Copy setup key')}
                                >
                                  {copiedItem === 'setup-key' ? (
                                    <CheckCircle className="h-5 w-5 text-green-600" />
                                  ) : (
                                    <Copy className="h-5 w-5 text-slate-600 dark:text-slate-300" />
                                  )}
                                  <span className="text-[10px] font-medium text-muted">
                                    {copiedItem === 'setup-key' ? translate('Copied') : translate('Copy')}
                                  </span>
                                </button>
                              </div>
                            </div>

                            <p className="text-xs text-amber-700 dark:text-amber-400">
                              {translate('Keep this key private. Anyone who has it could generate verification codes for your account.')}
                            </p>
                          </div>
                        )}

                        {/* Verification */}
                        <div className="space-y-3">
                          <div>
                            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                              {translate('Verify your authenticator')}
                            </h3>
                            <p className="text-xs text-muted mt-1">
                              {translate('Enter the six-digit code displayed in your authenticator app.')}
                            </p>
                          </div>

                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={twoFactorCode}
                            onChange={event =>
                              setTwoFactorCode(
                                event.target.value.replace(/\D/g, '').slice(0, 6)
                              )
                            }
                            placeholder="000000"
                            className="input-field text-center tracking-[0.5em] text-xl font-semibold"
                          />

                          <button
                            type="button"
                            onClick={() => void verifyTwoFactorSetup()}
                            disabled={
                              twoFactorVerifyLoading ||
                              twoFactorCode.length !== 6
                            }
                            className="btn-primary flex items-center justify-center gap-2 w-full text-sm py-3 rounded-xl disabled:opacity-50"
                          >
                            {twoFactorVerifyLoading ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                {translate('Verifying...')}
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-4 w-4" />
                                {translate('Verify and Enable')}
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setTwoFactorQr('')
                              setTwoFactorManualKey('')
                              setTwoFactorCode('')
                              setTwoFactorError('')
                              setTwoFactorMessage('')
                              setCopiedItem('')
                            }}
                            className="w-full rounded-xl px-4 py-2 text-sm font-medium text-muted hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            {translate('Cancel setup')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Feedback */}
            {twoFactorError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 p-3 text-sm text-red-700 dark:text-red-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{translate(twoFactorError)}</span>
              </div>
            )}

            {twoFactorMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/20 p-3 text-sm text-green-700 dark:text-green-400"
              >
                <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{translate(twoFactorMessage)}</span>
              </div>
            )}

            {/* Recovery Codes */}
            {twoFactorRecoveryCodes.length > 0 && (
              <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  <h3 className="font-bold text-amber-800 dark:text-amber-300">
                    {translate('Save your recovery codes!')}
                  </h3>
                </div>

                <p className="text-xs text-amber-800 dark:text-amber-300">
                  {translate('These codes are displayed only once. Each code can be used once if you lose access to your authenticator. Store them somewhere safe.')}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {twoFactorRecoveryCodes.map(code => (
                    <code
                      key={code}
                      className="rounded-lg border border-amber-200 dark:border-amber-900 bg-white dark:bg-slate-900 p-2 text-center text-xs font-mono text-slate-800 dark:text-slate-200"
                    >
                      {code}
                    </code>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void copyToClipboard(
                      twoFactorRecoveryCodes.join('\n'),
                      'recovery-codes'
                    )
                  }
                  className="flex items-center justify-center gap-2 w-full rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/40 transition-colors"
                >
                  {copiedItem === 'recovery-codes' ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      {translate('Recovery Codes Copied')}
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      {translate('Copy All Recovery Codes')}
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Google Sign-In account link; separate from the Drive storage connection. */}
          <div className="card space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700">
                <Link2 className="h-5 w-5 text-slate-700 dark:text-slate-200" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">{translate('Google sign-in')}</h2>
                <p className="text-xs text-muted">{translate('Link Google to this account after signing in with your existing FamilyVault method.')}</p>
              </div>
            </div>

            {googleAuthMessage && <p role="status" className="text-sm text-green-700 dark:text-green-400">{googleAuthMessage}</p>}
            {googleAuthError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{googleAuthError}</p>}

            {profile?.googleSignInLinked ? (
              <p className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-400">
                <CheckCircle className="h-4 w-4" />
                {translate('Google sign-in is linked to this account.')}
              </p>
            ) : profile?.emailVerified ? (
              <a href="/api/auth/google?flow=link" className="btn-secondary inline-flex w-full items-center justify-center gap-2 text-sm">
                <Link2 className="h-4 w-4" />
                {translate('Link Google sign-in')}
              </a>
            ) : (
              <p className="text-sm text-muted">{translate('Verify your FamilyVault email before linking Google.')}</p>
            )}
          </div>

          {/* Google Drive Integration */}
          <div className="card space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                <HardDrive className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-slate-900 dark:text-white">
                  {translate('Google Drive Integration')}
                </h2>

                <p className="text-xs text-muted">
                  {translate('Connect your personal Google Drive account.')}
                </p>
              </div>

              {!googleDriveLoading && (
                <span
                  className={cn(
                    'text-xs font-semibold px-2.5 py-1 rounded-full shrink-0',
                    googleDrive?.connected
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  )}
                >
                  {googleDrive?.connected
                    ? translate('Connected')
                    : translate('Not connected')}
                </span>
              )}
            </div>

            {googleDriveLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                {translate('Checking Google Drive connection...')}
              </div>
            ) : googleDrive?.connected ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-lg bg-slate-50 dark:bg-slate-800 p-3">
                  {googleDrive.pictureUrl ? (
                    <img
                      src={googleDrive.pictureUrl}
                      alt="Google account"
                      className="h-11 w-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-11 w-11 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                      <User className="h-5 w-5 text-blue-600" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {translate('Google account connected')}
                    </p>

                    <p className="text-sm text-muted truncate">
                      {googleDrive.email}
                    </p>
                  </div>

                  <CheckCircle className="h-5 w-5 text-green-500 ml-auto shrink-0" />
                </div>

                {googleDrive.connectedAt && (
                  <p className="text-xs text-muted">
                    {translate('Connected on')}{' '}
                    {new Date(
                      googleDrive.connectedAt
                    ).toLocaleDateString()}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void disconnectGoogleDrive()}
                  disabled={googleDriveDisconnecting}
                  className="flex items-center justify-center gap-2 w-full rounded-lg border border-red-200 dark:border-red-900 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                >
                  {googleDriveDisconnecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {translate('Disconnecting...')}
                    </>
                  ) : (
                  translate('Disconnect Google Drive')
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  {translate('Your Google Drive is not connected yet. Connect your own Google account to enable Google Drive integration.')}
                </p>

                <a
                  href="/api/integrations/google-drive/connect"
                  className="btn-primary inline-flex items-center justify-center gap-2 text-sm py-2 w-full"
                >
                  <HardDrive className="h-4 w-4" />
                  {translate('Connect Google Drive')}
                </a>
              </div>
            )}

            {googleDriveError && (
              <div
                role="alert"
                className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{googleDriveError}</span>
              </div>
            )}
          </div>

          {/* Profile Photo */}
          <div className="card space-y-4">
            <h2 className="font-bold text-slate-900 dark:text-white">
              {translate('Profile Photo')}
            </h2>

            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-gradient-to-br from-primary-400 to-navy-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt="Your profile photo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials || <User className="h-8 w-8" />
                )}
              </div>

              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadPhoto}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || removing || loading}
                  className="btn-primary text-sm py-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {translate('Uploading…')}
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" />
                      {profile?.avatarUrl
                        ? translate('Change Photo')
                        : translate('Upload Photo')}
                    </>
                  )}
                </button>

                {profile?.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => void removePhoto()}
                    disabled={uploading || removing}
                    className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 hover:underline disabled:opacity-50"
                  >
                    {removing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    {translate('Remove Photo')}
                  </button>
                )}

                <p className="text-xs text-muted">
                  {translate('JPG, PNG, or WebP · Maximum 5 MB')}
                </p>
              </div>
            </div>
          </div>

          {/* Edit Profile */}
          <div className="card space-y-5">
            <h2 className="font-bold text-slate-900 dark:text-white">
              {translate('Edit Profile')}
            </h2>

            <form
              onSubmit={handleSubmit(saveProfile)}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {translate('Full Name')}
                </label>

                <input
                  id="profile-name"
                  {...register('name')}
                  disabled={loading || saving}
                  className={cn(
                    'input-field',
                    errors.name && 'border-red-400'
                  )}
                />

                {errors.name && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-username"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {translate('Username')}
                </label>

                <input
                  id="profile-username"
                  {...register('username')}
                  disabled={loading || saving}
                  className={cn(
                    'input-field',
                    errors.username && 'border-red-400'
                  )}
                />

                {errors.username && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.username.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {translate('Email Address')}
                </label>

                <input
                  id="profile-email"
                  value={profile?.email ?? ''}
                  disabled
                  className="input-field opacity-60 cursor-not-allowed"
                />

                <p className="text-xs text-muted mt-1">
                  {translate('Email cannot be changed here.')}
                </p>
              </div>

              <button
                type="submit"
                disabled={saving || loading}
                className="btn-primary text-sm py-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {translate('Saving…')}
                  </>
                ) : saved ? (
                  <>
                    <CheckCircle className="h-4 w-4" />
                    {translate('Saved')}
                  </>
                ) : (
                  translate('Save Changes')
                )}
              </button>
            </form>

            <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
              <Link
                href="/forgot-password"
                className="inline-flex items-center gap-2 text-sm text-primary-600 dark:text-primary-400 hover:underline"
              >
                <Lock className="h-4 w-4" />
                {translate('Reset your password')}
              </Link>
            </div>
          </div>

          {/* Account Information */}
          <div className="card space-y-3">
            <h2 className="font-bold text-slate-900 dark:text-white">
              {translate('Account Information')}
            </h2>

            <div className="flex justify-between gap-4 text-sm">
              <span className="text-muted">{translate('Account role')}</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {profile?.role.replace('_', ' ') ?? '—'}
              </span>
            </div>

            <div className="flex justify-between gap-4 text-sm">
              <span className="text-muted">{translate('Member since')}</span>
              <span className="text-slate-800 dark:text-slate-200">
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString()
                  : '—'}
              </span>
            </div>

            <div className="flex justify-between gap-4 text-sm">
              <span className="text-muted">{translate('Last login')}</span>
              <span className="text-slate-800 dark:text-slate-200">
                {profile?.lastLoginAt
                  ? new Date(profile.lastLoginAt).toLocaleString()
                  : '—'}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Storage Tab */}
      {tab === 'storage' && (
        <div className="card space-y-4">
          <h2 className="font-bold text-slate-900 dark:text-white">
            {translate('Storage Usage')}
          </h2>

          {loading ? (
            <p className="text-sm text-muted">
              {translate('Loading storage information…')}
            </p>
          ) : (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-muted">
                  {translate('Used')}: {formatBytes(String(storageUsed))}
                </span>

                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {formatBytes(String(storageQuota))} {translate('total')}
                </span>
              </div>

              <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full"
                  style={{ width: `${storagePercent}%` }}
                />
              </div>

              <p className="text-xs text-muted">
                {storagePercent}% used ·{' '}
                {formatBytes(
                  String(Math.max(storageQuota - storageUsed, 0))
                )}{' '}
                {translate('available')}
              </p>

              <div className="flex items-center gap-2 text-sm text-muted">
                <HardDrive className="h-4 w-4" />
                {translate('Storage totals update when file uploads complete.')}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
