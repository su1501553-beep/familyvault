
'use client'
import { useLanguage } from '@/components/providers/LanguageProvider'
import { useEffect, useState } from 'react'
import {
  Settings,
  Bell,
  Moon,
  Sun,
  Monitor,
  Shield,
  Trash2,
  Check,
  Loader2,
  AlertCircle,
  Database,
  Cloud,
  HardDrive,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { cn } from '../../../../lib/utils'
import LanguageSelector from '@/components/providers/LanguageSelector'

type ThemeOption = 'light' | 'dark' | 'system'
type StorageProvider = 'SUPABASE' | 'GOOGLE_DRIVE'

type NotificationSettings = {
  notifyUploads: boolean
  notifyFamily: boolean
  notifyStorage: boolean
  notifySecurity: boolean
}

type UserSettings = NotificationSettings & {
  theme: ThemeOption
  storageProvider: StorageProvider
}

const defaultSettings: UserSettings = {
  theme: 'system',
  notifyUploads: true,
  notifyFamily: true,
  notifyStorage: true,
  notifySecurity: true,
  storageProvider: 'GOOGLE_DRIVE',
}

const themeOptions = [
  { value: 'light' as const, label: 'Light', icon: Sun },
  { value: 'dark' as const, label: 'Dark', icon: Moon },
  { value: 'system' as const, label: 'System', icon: Monitor },
]

const notificationOptions = [
  {
    key: 'notifyUploads' as const,
    label: 'Upload completions',
    desc: 'Notify when files finish uploading',
  },
  {
    key: 'notifyFamily' as const,
    label: 'Family invitations',
    desc: 'Notify for family group activity',
  },
  {
    key: 'notifyStorage' as const,
    label: 'Storage warnings',
    desc: 'Notify when storage is nearly full',
  },
  {
    key: 'notifySecurity' as const,
    label: 'Security alerts',
    desc: 'Notify for password changes and logins',
  },
]

export default function SettingsPage() {
  const { setTheme } = useTheme()
const { translate } = useLanguage()

  const [settings, setSettings] = useState<UserSettings>(defaultSettings)
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [googleDriveConnected, setGoogleDriveConnected] = useState(false)
  const [checkingGoogleDrive, setCheckingGoogleDrive] = useState(true)

  const [deletionLoading, setDeletionLoading] = useState(false)
  const [deletionMessage, setDeletionMessage] = useState('')
  const [deletionError, setDeletionError] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  // Load saved settings and Google Drive connection status.
  useEffect(() => {
    let active = true

    async function loadSettings() {
      try {
        setLoading(true)
        setError('')

        const response = await fetch('/api/settings', {
          method: 'GET',
          cache: 'no-store',
        })

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || translate('Unable to load settings.'))
        }

        if (!result.settings) {
          throw new Error(translate('Settings were not returned by the server.'))
        }

        if (!active) return

        const loadedSettings: UserSettings = {
          theme: result.settings.theme ?? 'system',
          notifyUploads: result.settings.notifyUploads ?? true,
          notifyFamily: result.settings.notifyFamily ?? true,
          notifyStorage: result.settings.notifyStorage ?? true,
          notifySecurity: result.settings.notifySecurity ?? true,

          // Preserve an existing Supabase preference.
          // Google Drive is the fallback for new/default settings.
          storageProvider:
            result.settings.storageProvider === 'SUPABASE'
              ? 'SUPABASE'
              : 'GOOGLE_DRIVE',
        }

        setSettings(loadedSettings)
        setTheme(loadedSettings.theme)
      } catch (err) {
        if (!active) return

        setError(
          err instanceof Error ? err.message : translate('Unable to load settings.')
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    async function loadGoogleDriveStatus() {
      try {
        setCheckingGoogleDrive(true)

        const response = await fetch('/api/integrations/google-drive/status', {
          method: 'GET',
          cache: 'no-store',
        })

        if (!response.ok) {
          throw new Error(translate('Unable to check Google Drive connection.'))
        }

        const result = await response.json()

        if (active) {
          setGoogleDriveConnected(Boolean(result.connected))
        }
      } catch {
        if (active) {
          setGoogleDriveConnected(false)
        }
      } finally {
        if (active) setCheckingGoogleDrive(false)
      }
    }

    loadSettings()
    loadGoogleDriveStatus()

    return () => {
      active = false
    }
  }, [setTheme])

  const changeTheme = (value: ThemeOption) => {
    setSettings(current => ({
      ...current,
      theme: value,
    }))

    setTheme(value)
    setSaved(false)
    setMessage('')
    setError('')
  }

  const changeStorageProvider = (value: StorageProvider) => {
    setSettings(current => ({
      ...current,
      storageProvider: value,
    }))

    setSaved(false)
    setMessage('')
    setError('')
  }

  const toggleNotification = (key: keyof NotificationSettings) => {
    setSettings(current => ({
      ...current,
      [key]: !current[key],
    }))

    setSaved(false)
    setMessage('')
    setError('')
  }

  // Save all settings to PostgreSQL.
  const saveSettings = async () => {
    try {
      setSaving(true)
      setSaved(false)
      setError('')
      setMessage('')

      const response = await fetch('/api/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      })

      const responseText = await response.text()

      let result: any

      try {
        result = responseText ? JSON.parse(responseText) : {}
      } catch {
        throw new Error(
          translate(`Server returned an invalid response (HTTP ${response.status}).`)
        )
      }

      if (!response.ok) {
        if (result.code === 'GOOGLE_DRIVE_NOT_CONNECTED') {
          throw new Error(
            translate('Connect your Google Drive account from the Profile page before selecting Google Drive.')
          )
        }

        if (result.code === 'GOOGLE_DRIVE_SCOPE_MISSING') {
          throw new Error(
            translate('Your Google Drive connection needs permission. Please reconnect Google Drive from your Profile page.')
          )
        }

        throw new Error(
          result.error ||
            translate(`Unable to save settings (HTTP ${response.status}).`)
        )
      }

      if (!result.settings) {
        throw new Error(translate('The server did not return the saved settings.'))
      }

      const savedSettings: UserSettings = {
        theme: result.settings.theme ?? 'system',
        notifyUploads: result.settings.notifyUploads ?? true,
        notifyFamily: result.settings.notifyFamily ?? true,
        notifyStorage: result.settings.notifyStorage ?? true,
        notifySecurity: result.settings.notifySecurity ?? true,

        // Correctly preserve the provider returned by the API.
        storageProvider:
          result.settings.storageProvider === 'SUPABASE'
            ? 'SUPABASE'
            : 'GOOGLE_DRIVE',
      }

      setSettings(savedSettings)
      setTheme(savedSettings.theme)
      setSaved(true)
      setMessage('Your settings have been saved successfully.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : translate('Unable to save settings.')
      )
    } finally {
      setSaving(false)
    }
  }

  // Request account deletion.
  const requestAccountDeletion = async () => {
    const confirmed = window.confirm(
      translate('Are you sure you want to request account deletion? Your account will not be deleted immediately. This submits a request for review.')
    )

    if (!confirmed) return

    try {
      setDeletionLoading(true)
      setDeletionMessage('')
      setDeletionError('')

      const response = await fetch('/api/account-deletion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      })

      const responseText = await response.text()

      let result: any

      try {
        result = responseText ? JSON.parse(responseText) : {}
      } catch {
        throw new Error(
          translate(`Server returned an invalid response (HTTP ${response.status}).`)
        )
      }

      if (!response.ok) {
        throw new Error(
          result.error ||
            result.message ||
            translate('Unable to submit your deletion request.')
        )
      }

      setDeletionMessage(
        result.message ||
          translate('Your account deletion request was submitted successfully.')
      )
    } catch (err) {
      setDeletionError(
        err instanceof Error
          ? err.message
          : translate('Unable to submit your deletion request.')
      )
    } finally {
      setDeletionLoading(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Page heading */}
      <div className="flex items-center gap-3">
        <Settings className="h-6 w-6 text-primary-600 dark:text-primary-400" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Settings
        </h1>
      </div>

      <div className="card">
        <LanguageSelector />
      </div>

      {/* Appearance */}
      <div className="card space-y-4">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Moon className="h-4 w-4" />
          Appearance
        </h2>

        <div className="grid grid-cols-3 gap-3">
          {themeOptions.map(({ value, label, icon: Icon }) => {
            const selected = mounted && settings.theme === value

            return (
              <button
                key={value}
                type="button"
                disabled={!mounted}
                onClick={() => changeTheme(value)}
                aria-pressed={selected}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors',
                  selected
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-600'
                )}
              >
                <Icon
                  className={cn(
                    'h-5 w-5',
                    selected
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-slate-500'
                  )}
                />

                <span
                  className={cn(
                    'text-sm font-medium',
                    selected
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-slate-600 dark:text-slate-400'
                  )}
                >
                  {label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Storage Provider */}
      <div className="card space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <HardDrive className="h-4 w-4" />
            {translate('Storage Provider')}
          </h2>

          <p className="mt-1 text-sm text-muted">
            {translate('Choose where your new files will be stored.')}
          </p>
        </div>

        {loading || checkingGoogleDrive ? (
          <div className="flex items-center gap-2 py-3 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            {translate('Checking storage settings...')}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Supabase */}
            <button
              type="button"
              onClick={() => changeStorageProvider('SUPABASE')}
              aria-pressed={settings.storageProvider === 'SUPABASE'}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors',
                settings.storageProvider === 'SUPABASE'
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
              )}
            >
              <Database
                className={cn(
                  'mt-0.5 h-6 w-6 shrink-0',
                  settings.storageProvider === 'SUPABASE'
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-slate-500'
                )}
              />

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  {translate('Supabase')}

                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {translate('Alternative')}
                  </span>
                </span>

                <span className="mt-1 block text-sm text-muted">
                  {translate('Store new files using your existing Supabase storage.')}
                </span>
              </span>

              {settings.storageProvider === 'SUPABASE' && (
                <Check className="h-5 w-5 shrink-0 text-primary-600 dark:text-primary-400" />
              )}
            </button>

            {/* Google Drive */}
            <button
              type="button"
              onClick={() => changeStorageProvider('GOOGLE_DRIVE')}
              aria-pressed={settings.storageProvider === 'GOOGLE_DRIVE'}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors',
                settings.storageProvider === 'GOOGLE_DRIVE'
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
              )}
            >
              <Cloud
                className={cn(
                  'mt-0.5 h-6 w-6 shrink-0',
                  settings.storageProvider === 'GOOGLE_DRIVE'
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-slate-500'
                )}
              />

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  {translate('Google Drive')}

                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    {translate('Recommended')}
                  </span>

                  {googleDriveConnected ? (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                      {translate('Connected')}
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                      {translate('Not connected')}
                    </span>
                  )}
                </span>

                <span className="mt-1 block text-sm text-muted">
                  {translate('Store new files in your connected Google Drive account.')}
                </span>

                {!googleDriveConnected && (
                  <span className="mt-2 block text-xs font-medium text-amber-700 dark:text-amber-400">
                    {translate('Connect Google Drive from your Profile page before saving this option.')}
                  </span>
                )}
              </span>

              {settings.storageProvider === 'GOOGLE_DRIVE' && (
                <Check className="h-5 w-5 shrink-0 text-primary-600 dark:text-primary-400" />
              )}
            </button>

            <p className="text-xs text-muted">
              {translate('Changing your provider affects new uploads only. Existing files remain in their original storage location. Your FamilyVault storage quota remains shared.')}
            </p>

            {!googleDriveConnected && (
              <a
                href="/dashboard/profile"
                className="inline-block text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
              >
                {translate('Go to Profile to connect Google Drive →')}
              </a>
            )}
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="card space-y-4">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Bell className="h-4 w-4" />
          {translate('Notifications')}
        </h2>

        {loading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            {translate('Loading notification preferences...')}
          </div>
        ) : (
          <div className="space-y-3">
            {notificationOptions.map(({ key, label, desc }) => (
              <div
                key={key}
                className="flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {translate(label)}
                  </p>
                  <p className="text-xs text-muted">
                    {translate(desc)}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-label={translate(label)}
                  aria-checked={settings[key]}
                  onClick={() => toggleNotification(key)}
                  className={cn(
                    'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                    settings[key]
                      ? 'bg-primary-600'
                      : 'bg-slate-200 dark:bg-slate-700'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform',
                      settings[key] ? 'translate-x-6' : 'translate-x-1'
                    )}
                  />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Privacy and Security */}
      <div className="card space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Shield className="h-4 w-4" />
          {translate('Privacy & Security')}
        </h2>

        <p className="text-sm text-muted">
          {translate('Manage your account security settings from the Profile page.')}
        </p>

        <a
          href="/dashboard/profile"
          className="text-sm text-primary-600 hover:underline dark:text-primary-400"
        >
          {translate('Go to Profile →')}
        </a>
      </div>

      {/* Danger Zone */}
      <div className="card space-y-3 border-red-200 dark:border-red-800">
        <h2 className="flex items-center gap-2 font-bold text-red-600 dark:text-red-400">
          <Trash2 className="h-4 w-4" />
          {translate('Danger Zone')}
        </h2>

        <p className="text-sm text-muted">
          {translate('Request permanent deletion of your account and associated data.')}
          {translate('This request will be reviewed before any deletion takes place.')}
        </p>

        <button
          type="button"
          onClick={requestAccountDeletion}
          disabled={deletionLoading}
          className="inline-flex items-center gap-2 rounded-xl border-2 border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
        >
          {deletionLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {translate('Submitting...')}
            </>
          ) : (
            <>
              <Trash2 className="h-4 w-4" />
              {translate('Request Account Deletion')}
            </>
          )}
        </button>

        {deletionMessage && (
          <p role="status" className="text-sm text-green-600 dark:text-green-400">
            {translate(deletionMessage)}
          </p>
        )}

        {deletionError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {translate(deletionError)}
          </p>
        )}
      </div>

      {/* Feedback */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {translate(error)}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400"
        >
          <Check className="h-4 w-4 shrink-0" />
          {translate(message)}
        </div>
      )}

      {/* Save button */}
      <button
        type="button"
        onClick={saveSettings}
        disabled={loading || saving}
        className="btn-primary inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {translate('Saving...')}
          </>
        ) : saved ? (
          <>
            <Check className="h-4 w-4" />
            {translate('Saved!')}
          </>
        ) : (
          translate('Save Settings')
        )}
      </button>
    </div>
  )
}
