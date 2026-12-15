
'use client'


import TranslatedText from '@/components/providers/TranslatedText'
import { useLanguage } from '@/components/providers/LanguageProvider'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Cookie,
  ShieldCheck,
  BarChart3,
  SlidersHorizontal,
  Check,
  Save,
  RotateCcw,
  Info,
} from 'lucide-react'

interface Preferences {
  essential: boolean
  functional: boolean
  analytics: boolean
}

type OptionalCategory = 'functional' | 'analytics'

const STORAGE_KEY = 'familyvault-cookie-preferences'

const defaultPreferences: Preferences = {
  essential: true,
  functional: false,
  analytics: false,
}

export default function CookiePreferences() {
  const { translate, language } = useLanguage()
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences)

  const [mounted, setMounted] = useState(false)
  const [saved, setSaved] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)

  // Load previously saved preferences.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)

      if (stored) {
        const parsed = JSON.parse(stored)

        setPreferences({
          essential: true,
          functional: parsed.functional === true,
          analytics: parsed.analytics === true,
        })

        if (parsed.savedAt) {
          setSavedAt(parsed.savedAt)
        }
      }
    } catch (error) {
      console.error('Could not load cookie preferences:', error)
    }

    setMounted(true)
  }, [])

  // Update optional preferences.
  const updatePreference = (
    category: OptionalCategory,
    enabled: boolean
  ) => {
    setPreferences((current) => ({
      ...current,
      [category]: enabled,
      essential: true,
    }))

    setSaved(false)
  }

  // Save current preferences.
  const savePreferences = (
    selected: Preferences = preferences
  ) => {
    const timestamp = new Date().toISOString()

    const data = {
      essential: true,
      functional: selected.functional,
      analytics: selected.analytics,
      savedAt: timestamp,
      version: 1,
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
window.dispatchEvent(
  new Event('familyvault:cookie-preferences-updated')
)
      setPreferences({
        essential: true,
        functional: selected.functional,
        analytics: selected.analytics,
      })

      setSavedAt(timestamp)
      setSaved(true)
    } catch (error) {
      console.error('Could not save cookie preferences:', error)
      setSaved(false)
    }
  }

  // Accept all categories.
  const acceptAll = () => {
    const allEnabled: Preferences = {
      essential: true,
      functional: true,
      analytics: true,
    }

    savePreferences(allEnabled)
  }

  // Reject all optional categories.
  const rejectOptional = () => {
    const essentialOnly: Preferences = {
      essential: true,
      functional: false,
      analytics: false,
    }

    savePreferences(essentialOnly)
  }

  // Restore default preferences.
  const resetPreferences = () => {
    const defaults: Preferences = {
      essential: true,
      functional: false,
      analytics: false,
    }

    savePreferences(defaults)
  }

  const categories = [
    {
      id: 'essential' as const,
      title: 'Essential Cookies',
      description:
        'These are necessary for FamilyVault to operate securely. They support authentication, account sessions, security protections, and core platform functionality.',
      icon: ShieldCheck,
      required: true,
      enabled: true,
    },
    {
      id: 'functional' as const,
      title: 'Functional Cookies',
      description:
        'These remember preferences and settings to improve your experience, such as display preferences and other convenience features.',
      icon: SlidersHorizontal,
      required: false,
      enabled: preferences.functional,
    },
    {
      id: 'analytics' as const,
      title: 'Analytics Cookies',
      description:
        'These may help us understand how visitors use FamilyVault, such as which pages are visited and how platform features are used, so we can improve the service.',
      icon: BarChart3,
      required: false,
      enabled: preferences.analytics,
    },
  ]

  const formattedSavedAt =
    savedAt && mounted
      ? new Date(savedAt).toLocaleString(language === 'am' ? 'am-ET' : 'en-US')
      : null

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-primary-50 to-white py-20 dark:from-navy-950 dark:to-slate-900">
        <div className="container-custom mx-auto max-w-3xl space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
            <Cookie className="h-8 w-8" />
          </div>

<h1 className="heading-xl">
  <TranslatedText text="Cookie Preferences" />
</h1>

<p className="text-muted">
  <TranslatedText text="Manage how FamilyVault uses cookies and local storage. You can change your preferences whenever you want."/>
</p>
        </div>
      </section>

      {/* Preferences */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom mx-auto max-w-3xl space-y-8">

          {/* Introduction */}
          <div className="space-y-3">
<h2 className="text-xl font-bold text-slate-900 dark:text-white">
  <TranslatedText text="Manage Your Choices" />
</h2>

<p className="text-sm leading-relaxed text-muted">
  <TranslatedText text="FamilyVault uses essential storage technologies to provide secure authentication and core platform functionality. Optional categories can be enabled or disabled below." />
</p>
          </div>

          {/* Cookie categories */}
          <div className="space-y-4">
            {categories.map((category) => {
              const Icon = category.icon

              return (
                <div
                  key={category.id}
                  className="card space-y-4 border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                        <TranslatedText text={category.title} />
                        </h3>

                        {category.required && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                           <TranslatedText text="Always Active" />
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm leading-relaxed text-muted">
                       <TranslatedText text={category.description} />
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-700">
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      {category.required
                        ? <TranslatedText text="Required for platform operation" />
                        : category.enabled
                          ? <TranslatedText text="Enabled" />
                          : <TranslatedText text="Disabled"/>}
                    </span>

                    {category.required ? (
                      <span
                        className="flex h-7 w-12 items-center justify-center rounded-full bg-emerald-600 text-white"
                        aria-label={translate('Essential cookies are always enabled')}>
                        <Check className="h-4 w-4" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={category.enabled}
                        aria-label={translate('Toggle {category}').replace('{category}', translate(category.title))}
                        onClick={() => {
                          if (
                            category.id === 'functional' ||
                            category.id === 'analytics'
                          ) {
                            updatePreference(
                              category.id,
                              !category.enabled
                            )
                          }
                        }}
                        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                          category.enabled
                            ? 'bg-emerald-600'
                            : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      >
                        <span
                          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                            category.enabled
                              ? 'translate-x-6'
                              : 'translate-x-1'
                          }`}
                        />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Information */}
          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />

            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-200">
              <TranslatedText text="Your privacy matters" />
              </h3>

              <p className="text-sm leading-relaxed text-blue-800 dark:text-blue-300">
                <TranslatedText text="Essential technologies cannot be disabled because they are needed for security and basic platform functionality. Optional preferences can be changed at any time." />
              </p>
            </div>
          </div>

          {/* Save status */}
          {saved && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300"
            >
              <Check className="h-5 w-5" />
              <TranslatedText text="Your cookie preferences have been saved." />
            </div>
          )}

          {/* Last saved */}
          {formattedSavedAt && (
            <p className="text-xs text-muted">
              <TranslatedText text="Last saved:" /> {formattedSavedAt}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3 border-t border-slate-200 pt-6 dark:border-slate-700 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => savePreferences()}
              disabled={!mounted}
              className="btn-primary inline-flex items-center justify-center gap-2 text-sm"
            >
              <Save className="h-4 w-4" />
              <TranslatedText text="Save My Preferences" />
            </button>

            <button
              type="button"
              onClick={acceptAll}
              disabled={!mounted}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Check className="h-4 w-4" />
              <TranslatedText text="Accept All" />
            </button>

            <button
              type="button"
              onClick={rejectOptional}
              disabled={!mounted}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <TranslatedText text="Reject Optional" />
            </button>

            <button
              type="button"
              onClick={resetPreferences}
              disabled={!mounted}
              className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <TranslatedText text="Reset" />
            </button>
          </div>

          {/* Related links */}
          <div className="card mt-8 space-y-3 bg-slate-50 p-6 text-center dark:bg-slate-800">
            <p className="text-sm text-muted">
          <TranslatedText text="Want to learn more about how we protect your information?" />
            </p>

            <div className="flex flex-wrap justify-center gap-4 text-sm font-semibold">
              <Link
                href="/privacy"
                className="text-primary-600 hover:underline dark:text-primary-400"
              >
                <TranslatedText text="Privacy Policy" />
              </Link>

              <Link
                href="/contact"
                className="text-primary-600 hover:underline dark:text-primary-400"
              >
                <TranslatedText text="Contact Us" />
              </Link>
            </div>
          </div>

        </div>
      </section>
    </>
  )
}
