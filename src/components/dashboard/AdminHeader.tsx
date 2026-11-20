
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
  Bell,
  ShieldCheck,
  Sun,
  Moon,
  Menu,
  Check,
  CheckCheck,
  X,
  Inbox,
  RefreshCw,
  Loader2,
} from 'lucide-react'
import { useTheme } from 'next-themes'

import ProfileAvatar from './ProfileAvatar'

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

interface AdminNotification {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  link: string | null
  createdAt: string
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

function normalizeNotifications(
  value: unknown
): AdminNotification[] {
  if (!Array.isArray(value)) return []

  return value.flatMap((item): AdminNotification[] => {
    if (!item || typeof item !== 'object') return []

    const notification = item as Record<string, unknown>

    if (
      typeof notification.id !== 'string' ||
      typeof notification.title !== 'string' ||
      typeof notification.message !== 'string' ||
      typeof notification.isRead !== 'boolean'
    ) {
      return []
    }

    return [
      {
        id: notification.id,
        type:
          typeof notification.type === 'string'
            ? notification.type
            : 'GENERAL',
        title: notification.title,
        message: notification.message,
        isRead: notification.isRead,
        link:
          typeof notification.link === 'string'
            ? notification.link
            : null,
        createdAt:
          typeof notification.createdAt === 'string'
            ? notification.createdAt
            : '',
      },
    ]
  })
}

export default function AdminHeader({
  onMenuClick,
  adminUser,
}: AdminHeaderProps) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()

  const [search, setSearch] = useState('')
  const [mounted, setMounted] = useState(false)

  const [isListening, setIsListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')

  const [notifications, setNotifications] = useState<
    AdminNotification[]
  >([])

  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [updatingNotificationId, setUpdatingNotificationId] =
    useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const notificationRef = useRef<HTMLDivElement | null>(null)
  const requestInProgressRef = useRef(false)
  const mountedRef = useRef(false)

  // Never use the resolved theme for server-dependent UI
  // until the component has mounted.
  const isDark = mounted && resolvedTheme === 'dark'

  useEffect(() => {
    mountedRef.current = true
    setMounted(true)

    return () => {
      mountedRef.current = false
    }
  }, [])

  // Load administrator notifications.
  const loadNotifications = useCallback(async () => {
    if (requestInProgressRef.current) return

    requestInProgressRef.current = true

    if (mountedRef.current) {
      setRefreshing(true)
    }

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(
          `Unable to load notifications (${response.status}).`
        )
      }

      const data = await response.json()

      if (!mountedRef.current) return

      const validNotifications = normalizeNotifications(
        data?.notifications
      )

      setNotifications(validNotifications)

      const serverCount = Number(data?.unreadCount)

      setUnreadCount(
        Number.isFinite(serverCount)
          ? Math.max(0, serverCount)
          : validNotifications.filter(
              (notification) => !notification.isRead
            ).length
      )
    } catch (error) {
      console.error('[admin-notifications]', error)
    } finally {
      requestInProgressRef.current = false

      if (mountedRef.current) {
        setRefreshing(false)
      }
    }
  }, [])

  // Initial notification load and automatic refresh.
  useEffect(() => {
    void loadNotifications()

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadNotifications()
      }
    }, 30000)

    const handleFocus = () => {
      void loadNotifications()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void loadNotifications()
      }
    }

    window.addEventListener('focus', handleFocus)

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    )

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', handleFocus)

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }
  }, [loadNotifications])

  // Refresh when the administrator opens the notification dropdown.
  useEffect(() => {
    if (notificationOpen) {
      void loadNotifications()
    }
  }, [notificationOpen, loadNotifications])

  // Close the notification dropdown on outside click or Escape.
  useEffect(() => {
    if (!notificationOpen) return

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        event.target instanceof Node &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener(
        'mousedown',
        handleOutsideClick
      )
      document.removeEventListener('keydown', handleEscape)
    }
  }, [notificationOpen])

  // Navigate only to safe internal notification destinations.
  const navigateToNotification = (link: string | null) => {
    setNotificationOpen(false)

    if (
      link &&
      link.startsWith('/') &&
      !link.startsWith('//') &&
      !link.includes('\\')
    ) {
      router.push(link)
    }
  }

  // Mark one notification as read.
  const markNotificationRead = async (
    notification: AdminNotification
  ) => {
    if (
      updatingNotificationId !== null ||
      loadingNotifications
    ) {
      return
    }

    if (!notification.isRead) {
      setUpdatingNotificationId(notification.id)

      try {
        const response = await fetch('/api/admin/notifications', {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            id: notification.id,
          }),
        })

        if (!response.ok) {
          throw new Error(
            'Failed to mark notification as read.'
          )
        }

        if (!mountedRef.current) return

        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, isRead: true }
              : item
          )
        )

        setUnreadCount((current) => Math.max(0, current - 1))
      } catch (error) {
        console.error('[admin-notification-read]', error)
        return
      } finally {
        if (mountedRef.current) {
          setUpdatingNotificationId(null)
        }
      }
    }

    navigateToNotification(notification.link)
  }

  // Mark all notifications as read.
  const markAllRead = async () => {
    if (
      unreadCount === 0 ||
      loadingNotifications ||
      updatingNotificationId !== null
    ) {
      return
    }

    setLoadingNotifications(true)

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          markAllRead: true,
        }),
      })

      if (!response.ok) {
        throw new Error(
          'Failed to mark all notifications as read.'
        )
      }

      if (!mountedRef.current) return

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
        }))
      )

      setUnreadCount(0)
    } catch (error) {
      console.error('[admin-mark-all-read]', error)
    } finally {
      if (mountedRef.current) {
        setLoadingNotifications(false)
      }
    }
  }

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

  // Format notification timestamps safely.
  const formatDate = (date: string) => {
    if (!date) return 'Recently'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Recently'
    }

    return parsedDate.toLocaleString()
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-800 sm:px-4 md:px-6">

      {/* Mobile menu */}
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open admin navigation menu"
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
            placeholder="Search admin panel..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search admin sections and users"
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          />
        </div>

        <button
          type="submit"
          aria-label="Search admin panel"
          title="Search"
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
          {voiceError || (isListening ? 'Listening...' : '')}
        </span>
      </form>

      {/* Header actions */}
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:gap-3">

        {/* Admin badge */}
        <span className="hidden items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 sm:flex">
          <ShieldCheck className="h-4 w-4" />
          Admin Panel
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
              ? 'Change theme'
              : isDark
                ? 'Switch to light theme'
                : 'Switch to dark theme'
          }
          title={
            !mounted
              ? 'Change theme'
              : isDark
                ? 'Switch to light theme'
                : 'Switch to dark theme'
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

        {/* Admin notifications */}
        <div ref={notificationRef} className="relative">
          <button
            type="button"
            onClick={() =>
              setNotificationOpen((current) => !current)
            }
            aria-label={`Notifications: ${unreadCount} unread`}
            aria-expanded={notificationOpen}
            aria-haspopup="true"
            aria-controls="admin-notification-dropdown"
            title={`${unreadCount} unread notifications`}
            className={`relative rounded-lg p-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 ${
              unreadCount > 0
                ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20'
                : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'
            }`}
          >
            <Bell
              className={`h-5 w-5 ${
                unreadCount > 0
                  ? 'fill-red-100 dark:fill-red-900/40'
                  : ''
              }`}
            />

            {unreadCount > 0 && (
              <>
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold text-white dark:border-slate-800">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>

                <span className="absolute right-1 top-1 h-2 w-2 animate-ping rounded-full bg-red-500 opacity-60" />
              </>
            )}
          </button>

          {/* Notification dropdown */}
          {notificationOpen && (
            <div
              id="admin-notification-dropdown"
              className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-800"
            >
              {/* Dropdown header */}
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Notifications
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {unreadCount} unread notifications
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void loadNotifications()}
                    disabled={refreshing}
                    title="Refresh notifications"
                    aria-label="Refresh notifications"
                    className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-700"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${
                        refreshing ? 'animate-spin' : ''
                      }`}
                    />
                  </button>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllRead()}
                      disabled={
                        loadingNotifications ||
                        updatingNotificationId !== null
                      }
                      title="Mark all as read"
                      aria-label="Mark all notifications as read"
                      className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-700"
                    >
                      {loadingNotifications ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCheck className="h-4 w-4" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setNotificationOpen(false)}
                    aria-label="Close notifications"
                    className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Notification list */}
              <div className="max-h-[400px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
                      <Inbox className="h-6 w-6 text-slate-400" />
                    </div>

                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      No notifications yet
                    </p>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      New admin alerts will appear here.
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() =>
                        void markNotificationRead(notification)
                      }
                      disabled={
                        loadingNotifications ||
                        (updatingNotificationId !== null &&
                          updatingNotificationId !== notification.id)
                      }
                      className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50 focus:outline-none focus:bg-slate-100 disabled:cursor-wait dark:border-slate-700 dark:hover:bg-slate-700/60 dark:focus:bg-slate-700 ${
                        !notification.isRead
                          ? 'bg-red-50/70 dark:bg-red-900/10'
                          : ''
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notification.isRead
                            ? 'bg-slate-300 dark:bg-slate-600'
                            : 'bg-red-600'
                        }`}
                      />

                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {notification.title}
                          </span>

                          {updatingNotificationId === notification.id && (
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary-500" />
                          )}
                        </span>

                        <span className="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-300">
                          {notification.message}
                        </span>

                        <span className="mt-2 block text-[11px] text-slate-400">
                          {formatDate(notification.createdAt)}
                        </span>
                      </span>

                      {!notification.isRead && (
                        <span className="mt-1 shrink-0 text-red-600">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>

              {/* Dropdown footer */}
              <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-700">
                <Link
                  href="/admin/notifications"
                  onClick={() => setNotificationOpen(false)}
                  className="block text-center text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
                >
                  View all notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Admin profile */}
        <Link
          href="/dashboard/profile"
          aria-label="Open admin profile"
          title={adminUser?.name || 'Admin profile'}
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
