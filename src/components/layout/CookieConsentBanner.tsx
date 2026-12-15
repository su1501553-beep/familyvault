
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/components/providers/LanguageProvider'
import {
  Cookie,
  ShieldCheck,
  Settings,
  X,
} from 'lucide-react'

const STORAGE_KEY = 'familyvault-cookie-preferences'

interface CookiePreferences {
  essential: boolean
  functional: boolean
  analytics: boolean
  savedAt: string
  version: number
}

export default function CookieConsentBanner() {
  const { translate } = useLanguage()
  const [visible, setVisible] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const checkPreferences = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY)
        setVisible(!stored)
      } catch (error) {
        console.error('Could not check cookie preferences:', error)
        setVisible(true)
      }

      setMounted(true)
    }

    checkPreferences()

    // Update when preferences are saved on the same page.
    const handlePreferencesUpdated = () => {
      setVisible(false)
    }

    // Update when preferences change in another browser tab.
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setVisible(!event.newValue)
      }
    }

    window.addEventListener(
      'familyvault:cookie-preferences-updated',
      handlePreferencesUpdated
    )

    window.addEventListener('storage', handleStorageChange)

    return () => {
      window.removeEventListener(
        'familyvault:cookie-preferences-updated',
        handlePreferencesUpdated
      )

      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const saveChoice = (
    functional: boolean,
    analytics: boolean
  ) => {
    const preferences: CookiePreferences = {
      essential: true,
      functional,
      analytics,
      savedAt: new Date().toISOString(),
      version: 1,
    }

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(preferences)
      )

      setVisible(false)

      window.dispatchEvent(
        new Event('familyvault:cookie-preferences-updated')
      )
    } catch (error) {
      console.error('Could not save cookie preferences:', error)
    }
  }

  if (!mounted || !visible) {
    return null
  }

  return (
    <div
      role="dialog"
      aria-label={translate('Cookie preferences')}
      aria-describedby="cookie-consent-description"
      className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-5"
    >
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800">
        {/* Header */}
        <div className="flex items-start gap-4 p-5 sm:p-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
            <Cookie className="h-6 w-6" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {translate('Your Privacy Matters')}
            </h2>

            <p
              id="cookie-consent-description"
              className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
            >
              {translate('FamilyVault uses essential cookies and local storage to keep your account secure and the platform working. With your permission, we may also use optional functional and analytics technologies to improve your experience.')}
            </p>

            <Link
              href="/cookies"
              onClick={() => setVisible(false)}
              className="mt-2 inline-block text-sm font-semibold text-primary-600 hover:underline dark:text-primary-400"
            >
              {translate('Learn more about cookie preferences')}
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label={translate('Close cookie message')}
            title={translate('Close')}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900/50 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {translate('Essential cookies are always active.')}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/cookies"
              onClick={() => setVisible(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-white dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4" />
              {translate('Manage Preferences')}
            </Link>

            <button
              type="button"
              onClick={() => saveChoice(false, false)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-white dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {translate('Reject Optional')}
            </button>

            <button
              type="button"
              onClick={() => saveChoice(true, true)}
              className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
            >
              {translate('Accept All')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
