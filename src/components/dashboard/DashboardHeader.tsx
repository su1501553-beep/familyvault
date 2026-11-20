
'use client'

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Search,
  Mic,
  Menu,
  Sun,
  Moon,
  X,
} from 'lucide-react'
import { useTheme } from 'next-themes'

import ProfileAvatar from './ProfileAvatar'

interface DashboardHeaderProps {
  onMenuClick: () => void
  user?: {
    id: string
    name: string
    email: string
    avatarUrl: string | null
    role: string
  }
}

interface HeaderProfile {
  id: string
  name: string
  email: string
  avatarUrl: string | null
}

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

export default function DashboardHeader({
  onMenuClick,
  user,
}: DashboardHeaderProps) {
  const router = useRouter()

  const [search, setSearch] = useState('')
  const [mounted, setMounted] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  const [profile, setProfile] = useState<HeaderProfile | null>(
    user
      ? {
          id: user.id,
          name: user.name,
          email: user.email,
          avatarUrl: user.avatarUrl,
        }
      : null
  )

  const { resolvedTheme, setTheme } = useTheme()

  // Mark the component as mounted after the first browser render.
  useEffect(() => {
    setMounted(true)
  }, [])

  // Synchronize the authenticated user.
  useEffect(() => {
    if (!user) {
      setProfile(null)
      return
    }

    setProfile({
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
    })
  }, [user?.id, user?.name, user?.email, user?.avatarUrl])

  // Load the latest profile.
  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      try {
        const response = await fetch('/api/profile', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        })

        if (!response.ok) return

        const result = await response.json()

        if (active && result.success && result.user) {
          setProfile({
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            avatarUrl: result.user.avatarUrl ?? null,
          })
        }
      } catch (error) {
        console.error(
          '[Dashboard header] Unable to load profile:',
          error
        )
      }
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [user?.id])

  // Listen for profile updates from other dashboard components.
  useEffect(() => {
    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{
        name?: string
        avatarUrl?: string | null
      }>

      setProfile((current) => {
        if (!current) return current

        return {
          ...current,
          ...(customEvent.detail.name !== undefined && {
            name: customEvent.detail.name,
          }),
          ...(customEvent.detail.avatarUrl !== undefined && {
            avatarUrl: customEvent.detail.avatarUrl,
          }),
        }
      })
    }

    window.addEventListener(
      'familyvault:profile-updated',
      handleProfileUpdate
    )

    return () => {
      window.removeEventListener(
        'familyvault:profile-updated',
        handleProfileUpdate
      )
    }
  }, [])

  // Load unread notification count and refresh periodically.
  useEffect(() => {
    let active = true

    const loadUnreadCount = async () => {
      try {
        const response = await fetch('/api/notifications', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        })

        if (!response.ok) return

        const result = await response.json()

        if (active) {
          const count = Number(result.unreadCount)

          setUnreadCount(
            Number.isFinite(count) ? Math.max(0, count) : 0
          )
        }
      } catch {
        // Keep the last known count if the request fails.
      }
    }

    void loadUnreadCount()

    const interval = window.setInterval(
      loadUnreadCount,
      30000
    )

    const handleFocus = () => {
      void loadUnreadCount()
    }

    window.addEventListener('focus', handleFocus)

    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  // Stop voice recognition when the component unmounts.
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      recognitionRef.current = null
    }
  }, [])

  // Global file search.
  const runSearch = (query: string) => {
    const cleanQuery = query.trim()

    if (cleanQuery) {
      router.push(
        `/dashboard/files?search=${encodeURIComponent(cleanQuery)}`
      )
    } else {
      router.push('/dashboard/files')
    }

    window.dispatchEvent(
      new CustomEvent('familyvault:global-search', {
        detail: { query: cleanQuery },
      })
    )
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    runSearch(search)
  }

  // Voice search.
  const startVoiceSearch = () => {
    setVoiceError('')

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

    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }

    try {
      const recognition = new SpeechRecognition()

      recognition.lang = 'en-US'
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
    } catch {
      setIsListening(false)
      setVoiceError(
        'Unable to start voice search. Please try again.'
      )
    }
  }

  const stopVoiceSearch = () => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }

  // Keep the server and first client render identical.
  // Only read the resolved browser theme after mounting.
  const isDark = mounted && resolvedTheme === 'dark'

  const hasUnread = unreadCount > 0

  return (
    <header className="sticky top-0 z-20 flex h-16 flex-shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3 dark:border-slate-800 dark:bg-slate-900 sm:px-4 md:px-6">

      {/* Mobile Menu */}
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open dashboard navigation menu"
        aria-controls="dashboard-sidebar"
        className="flex-shrink-0 rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Search */}
      <form
        onSubmit={handleSearch}
        role="search"
        className="relative flex min-w-0 max-w-xl flex-1 items-center"
      >
        <div className="relative flex w-full items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />

          <input
            type="search"
            placeholder="Search files and folders..."
            aria-label="Search files and folders"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-20 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-primary-500 dark:focus:bg-slate-800"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-11 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="submit"
            aria-label="Search"
            title="Search"
            className="absolute right-2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200 hover:text-primary-600 dark:hover:bg-slate-700 dark:hover:text-primary-400"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </form>

      {/* Header Actions */}
      <div className="ml-auto flex flex-shrink-0 items-center gap-1 sm:gap-2">

        {/* Voice Search */}
        <button
          type="button"
          onClick={
            isListening
              ? stopVoiceSearch
              : startVoiceSearch
          }
          aria-label={
            isListening
              ? 'Stop voice search'
              : 'Start voice search'
          }
          aria-pressed={isListening}
          title={
            voiceError ||
            (isListening
              ? 'Stop listening'
              : 'Search using your voice')
          }
          className={`
            rounded-xl p-2 transition-all duration-200
            focus-visible:outline-none focus-visible:ring-2
            focus-visible:ring-primary-500
            ${
              isListening
                ? 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400'
                : 'text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-primary-400'
            }
          `}
        >
          <Mic
            className={`h-[18px] w-[18px] ${
              isListening ? 'animate-pulse' : ''
            }`}
          />
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={() => {
            if (!mounted) return

            setTheme(isDark ? 'light' : 'dark')
          }}
          aria-label={
            isDark
              ? 'Switch to light mode'
              : 'Switch to dark mode'
          }
          title={
            isDark
              ? 'Switch to light mode'
              : 'Switch to dark mode'
          }
          disabled={!mounted}
          className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-primary-400"
        >
          {!mounted ? (
            <span
              aria-hidden="true"
              className="block h-[18px] w-[18px]"
            />
          ) : isDark ? (
            <Sun className="h-[18px] w-[18px]" />
          ) : (
            <Moon className="h-[18px] w-[18px]" />
          )}
        </button>

        {/* Notifications */}
        <Link
          href="/dashboard/notifications"
          aria-label={
            hasUnread
              ? `Notifications, ${unreadCount} unread`
              : 'Notifications'
          }
          title={
            hasUnread
              ? `${unreadCount} unread notifications`
              : 'Notifications'
          }
          className="relative rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-primary-400"
        >
          <Bell className="h-[18px] w-[18px]" />

          {hasUnread && (
            <span className="absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[9px] font-bold leading-none text-white dark:border-slate-900">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        {/* Divider */}
        <div className="mx-1 hidden h-7 w-px bg-slate-200 dark:bg-slate-700 sm:block" />

        {/* User Profile */}
        <Link
          href="/dashboard/profile"
          aria-label={
            profile?.email
              ? `My profile: ${profile.email}`
              : 'My profile'
          }
          title={profile?.name || 'My profile'}
          className="flex-shrink-0 rounded-full ring-2 ring-transparent transition-all hover:ring-primary-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <ProfileAvatar
            key={profile?.id ?? 'no-profile'}
            src={profile?.avatarUrl}
            name={profile?.name}
            size={36}
          />
        </Link>
      </div>

      {/* Accessible voice search status */}
      <span className="sr-only" aria-live="polite">
        {voiceError || (isListening ? 'Listening for search' : '')}
      </span>
    </header>
  )
}
