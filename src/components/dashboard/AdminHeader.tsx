
'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Search,
  Mic,
  ShieldCheck,
  Sun,
  Moon,
  Menu,
} from 'lucide-react'
import { useTheme } from 'next-themes'

import ProfileAvatar from './ProfileAvatar'
import NotificationMenu from './NotificationMenu'
import { useLanguage } from '@/components/providers/LanguageProvider'

interface SpeechRecognitionResultLike {
  0: {
    transcript: string
  }
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionErrorLike {
  error: string
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor
  webkitSpeechRecognition?: SpeechRecognitionConstructor
}

interface AdminHeaderProps {
  onMenuClick: () => void
  adminUser?: {
    name: string | null
    email: string
    role: string
    avatarUrl?: string | null
  }
}

const adminSearchTargets = [
  {
    label: 'Overview',
    href: '/admin',
    keywords: ['overview', 'dashboard', 'home'],
  },
  {
    label: 'Notifications',
    href: '/admin/notifications',
    keywords: ['notifications', 'notification', 'alerts'],
  },
  {
    label: 'Manage Users',
    href: '/admin/users',
    keywords: ['manage users', 'users', 'accounts', 'members'],
  },
  {
    label: 'Storage',
    href: '/admin/storage',
    keywords: ['storage', 'space', 'usage'],
  },
  {
    label: 'Support Tickets',
    href: '/admin/support',
    keywords: ['support', 'tickets', 'help'],
  },
  {
    label: 'Audit Logs',
    href: '/admin/audit-logs',
    keywords: ['audit', 'logs', 'activity history'],
  },
  {
    label: 'System Health',
    href: '/admin/system-health',
    keywords: ['system health', 'health', 'system status'],
  },
  {
    label: 'Settings',
    href: '/admin/settings',
    keywords: ['settings', 'configuration', 'preferences'],
  },
]

export default function AdminHeader({
  onMenuClick,
  adminUser,
}: AdminHeaderProps) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const { translate, language } = useLanguage()

  const [search, setSearch] = useState('')
  const [mounted, setMounted] = useState(false)

  const [isListening, setIsListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  // Never use the resolved theme for server-dependent UI
  // until the component has mounted.
  const isDark = mounted && resolvedTheme === 'dark'

  useEffect(() => {
    setMounted(true)
  }, [])

  // Search administrator sections and registered users.
  const runSearch = (query: string) => {
    const cleanQuery = query.trim()

    if (!cleanQuery) return

    const normalized = cleanQuery.toLowerCase()

    const target = adminSearchTargets.find(
      (item) =>
        item.label.toLowerCase() === normalized ||
        item.keywords.includes(normalized)
    )

    if (target) {
      router.push(target.href)
      return
    }

    router.push(
      `/admin/users?search=${encodeURIComponent(cleanQuery)}`
    )
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    runSearch(search)
  }

  // Voice search.
  const startVoiceSearch = () => {
    setVoiceError('')

    // Clicking again stops an active recording.
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      return
    }

    const speechWindow = window as SpeechRecognitionWindow

    const SpeechRecognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setVoiceError(
        'Voice search is not supported by this browser.'
      )
      return
    }

    try {
      const recognition = new SpeechRecognition()

      recognition.lang = language === 'am' ? 'am-ET' : 'en-US'
      recognition.interimResults = false
      recognition.maxAlternatives = 1

      recognition.onresult = (event) => {
        const transcript =
          event.results[0]?.[0]?.transcript?.trim()

        if (transcript) {
          setSearch(transcript)
          runSearch(transcript)
        }
      }

      recognition.onerror = (event) => {
        setVoiceError(
          event.error === 'not-allowed'
            ? 'Please allow microphone access in your browser.'
            : 'Voice search could not start. Please try again.'
        )
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
      }

      recognitionRef.current = recognition
      setIsListening(true)

      recognition.start()
    } catch (error) {
      console.error('[admin-voice-search]', error)

      setIsListening(false)
      recognitionRef.current = null

      setVoiceError(
        'Unable to start voice search. Please try again.'
      )
    }
  }

  // Stop voice recognition when the component unmounts.
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop()
      } catch {
        // Recognition may already have stopped.
      }

      recognitionRef.current = null
    }
  }, [])

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-800 sm:px-4 md:px-6">

      {/* Mobile menu */}
      <button
        type="button"
        onClick={onMenuClick}
        aria-label={translate('Open admin navigation menu')}
        className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-slate-400 dark:hover:bg-slate-700 md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Admin global search */}
      <form
        onSubmit={handleSearch}
        role="search"
        className="relative flex min-w-0 max-w-md flex-1 items-center gap-1.5"
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="search"
            placeholder={translate('Search admin panel...')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={translate('Search admin sections and users')}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          />
        </div>

        <button
          type="submit"
          aria-label={translate('Search admin panel')}
          title={translate('Search')}
          className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Voice search */}
        <button
          type="button"
          onClick={startVoiceSearch}
          aria-label={
            isListening
              ? translate('Stop voice search')
              : translate('Start voice search')
          }
          aria-pressed={isListening}
          title={
            (voiceError ? translate(voiceError) : '') ||
            (isListening
              ? translate('Stop listening')
              : translate('Search using your voice'))
          }
          className={`shrink-0 rounded-xl border p-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 ${
            isListening
              ? 'border-red-300 bg-red-50 text-red-600 dark:border-red-700 dark:bg-red-950'
              : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'
          }`}
        >
          <Mic
            className={`h-4 w-4 ${
              isListening ? 'animate-pulse' : ''
            }`}
          />
        </button>

        <span className="sr-only" aria-live="polite">
          {(voiceError ? translate(voiceError) : '') || (isListening ? translate('Listening...') : '')}
        </span>
      </form>

      {/* Header actions */}
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:gap-3">

        {/* Admin badge */}
        <span className="hidden items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 sm:flex">
          <ShieldCheck className="h-4 w-4" />
          {translate('Admin Panel')}
        </span>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={() => {
            if (mounted) {
              setTheme(isDark ? 'light' : 'dark')
            }
          }}
          aria-label={
            !mounted
              ? translate('Change theme')
              : isDark
                ? translate('Switch to light theme')
                : translate('Switch to dark theme')
          }
          title={
            !mounted
              ? translate('Change theme')
              : isDark
                ? translate('Switch to light theme')
                : translate('Switch to dark theme')
          }
          disabled={!mounted}
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-700"
        >
          {!mounted ? (
            <span className="block h-4 w-4" />
          ) : isDark ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <NotificationMenu admin />

        {/* Admin profile */}
        <Link
          href="/dashboard/profile"
          aria-label={translate('Open admin profile')}
          title={adminUser?.name || translate('Admin profile')}
          className="flex shrink-0 items-center justify-center rounded-full transition-opacity hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
        >
          <ProfileAvatar
            src={adminUser?.avatarUrl ?? null}
            name={adminUser?.name ?? 'Administrator'}
            size={36}
          />
        </Link>
      </div>
    </header>
  )
}
