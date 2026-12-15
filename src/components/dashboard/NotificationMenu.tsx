'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Check,
  CheckCheck,
  Inbox,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'

interface NotificationItem {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  link: string | null
  createdAt: string
}

function normalizeNotifications(value: unknown): NotificationItem[] {
  if (!Array.isArray(value)) return []

  return value.flatMap((entry): NotificationItem[] => {
    if (!entry || typeof entry !== 'object') return []

    const item = entry as Record<string, unknown>
    if (
      typeof item.id !== 'string' ||
      typeof item.title !== 'string' ||
      typeof item.message !== 'string' ||
      typeof item.isRead !== 'boolean'
    ) return []

    return [{
      id: item.id,
      type: typeof item.type === 'string' ? item.type : 'GENERAL',
      title: item.title,
      message: item.message,
      isRead: item.isRead,
      link: typeof item.link === 'string' ? item.link : null,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    }]
  })
}

export default function NotificationMenu({ admin = false }: { admin?: boolean }) {
  const router = useRouter()
  const { translate, language } = useLanguage()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const inFlightRef = useRef(false)
  const mountedRef = useRef(false)
  const endpoint = admin ? '/api/admin/notifications' : '/api/notifications'
  const pageHref = admin ? '/admin/notifications' : '/dashboard/notifications'

  const loadNotifications = useCallback(async () => {
    if (inFlightRef.current || !mountedRef.current) return
    inFlightRef.current = true
    setRefreshing(true)
    setError('')

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      })

      if (!response.ok) throw new Error('Unable to load notifications.')

      const result = await response.json()
      if (!mountedRef.current) return

      const validNotifications = normalizeNotifications(result?.notifications)
      const serverUnreadCount = Number(result?.unreadCount)
      setNotifications(validNotifications)
      setUnreadCount(Number.isFinite(serverUnreadCount)
        ? Math.max(0, serverUnreadCount)
        : validNotifications.filter((item) => !item.isRead).length)
    } catch (loadError) {
      if (mountedRef.current) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load notifications.')
      }
    } finally {
      inFlightRef.current = false
      if (mountedRef.current) {
        setRefreshing(false)
        setLoading(false)
      }
    }
  }, [endpoint])

  useEffect(() => {
    mountedRef.current = true
    setLoading(true)
    void loadNotifications()

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadNotifications()
    }, 30000)
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void loadNotifications()
    }
    window.addEventListener('focus', refreshIfVisible)
    document.addEventListener('visibilitychange', refreshIfVisible)

    return () => {
      mountedRef.current = false
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshIfVisible)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [loadNotifications])

  useEffect(() => {
    if (open) void loadNotifications()
  }, [open, loadNotifications])

  useEffect(() => {
    if (!open) return
    const onOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && event.target instanceof Node && !menuRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutsideClick)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('mousedown', onOutsideClick)
      document.removeEventListener('keydown', onEscape)
    }
  }, [open])

  const markRead = async (notification: NotificationItem) => {
    if (!notification.isRead) {
      setUpdatingId(notification.id)
      try {
        const response = await fetch(endpoint, {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ id: notification.id }),
        })
        if (!response.ok) throw new Error('Failed to mark notification as read.')
        if (!mountedRef.current) return
        setNotifications((current) => current.map((item) => item.id === notification.id
          ? { ...item, isRead: true }
          : item))
        setUnreadCount((current) => Math.max(0, current - 1))
      } catch (updateError) {
        setError(updateError instanceof Error ? updateError.message : 'Failed to mark notification as read.')
        return
      } finally {
        if (mountedRef.current) setUpdatingId(null)
      }
    }

    setOpen(false)
    if (notification.link?.startsWith('/') && !notification.link.startsWith('//') && !notification.link.includes('\\')) {
      router.push(notification.link)
    }
  }

  const markAllRead = async () => {
    if (unreadCount === 0 || loading || updatingId !== null) return
    setLoading(true)
    try {
      const response = await fetch(endpoint, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      })
      if (!response.ok) throw new Error('Failed to mark all notifications as read.')
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })))
      setUnreadCount(0)
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Failed to mark all notifications as read.')
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }

  const formatDate = (value: string) => {
    if (!value) return translate('Recently')
    const date = new Date(value)
    return Number.isNaN(date.getTime())
      ? translate('Recently')
      : date.toLocaleString(language === 'am' ? 'am-ET' : 'en-US')
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={translate('Notifications: {count} unread').replace('{count}', String(unreadCount))}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={admin ? 'admin-notification-dropdown' : 'user-notification-dropdown'}
        title={translate('{count} unread notifications').replace('{count}', String(unreadCount))}
        className={`relative rounded-lg p-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 ${unreadCount > 0 ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'}`}
      >
        <Bell className={`h-5 w-5 ${unreadCount > 0 ? 'fill-red-100 dark:fill-red-900/40' : ''}`} />
        {unreadCount > 0 && <>
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold text-white dark:border-slate-800">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
          <span className="absolute right-1 top-1 h-2 w-2 animate-ping rounded-full bg-red-500 opacity-60" />
        </>}
      </button>

      {open && <div
        id={admin ? 'admin-notification-dropdown' : 'user-notification-dropdown'}
        role="dialog"
        aria-label={translate('Notifications')}
        className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{translate('Notifications')}</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {translate('{count} unread notifications').replace('{count}', String(unreadCount))}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => void loadNotifications()} disabled={refreshing} title={translate('Refresh notifications')} aria-label={translate('Refresh notifications')} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-700">
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            {unreadCount > 0 && <button type="button" onClick={() => void markAllRead()} disabled={loading || updatingId !== null} title={translate('Mark all as read')} aria-label={translate('Mark all notifications as read')} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-700">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
            </button>}
            <button type="button" onClick={() => setOpen(false)} aria-label={translate('Close notifications')} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error && <p role="alert" className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">{translate(error)}</p>}
        <div className="max-h-[400px] overflow-y-auto">
          {loading && notifications.length === 0 ? <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />{translate('Loading notifications...')}</div>
            : notifications.length === 0 ? <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700"><Inbox className="h-6 w-6 text-slate-400" /></div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{translate('No notifications yet')}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{translate(admin ? 'New admin alerts will appear here.' : 'New account updates will appear here.')}</p>
            </div>
            : notifications.map((notification) => <button
              key={notification.id}
              type="button"
              onClick={() => void markRead(notification)}
              disabled={loading || (updatingId !== null && updatingId !== notification.id)}
              className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50 focus:outline-none focus:bg-slate-100 disabled:cursor-wait dark:border-slate-700 dark:hover:bg-slate-700/60 dark:focus:bg-slate-700 ${!notification.isRead ? 'bg-red-50/70 dark:bg-red-900/10' : ''}`}
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-slate-300 dark:bg-slate-600' : 'bg-red-600'}`} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{notification.title}</span>
                  {updatingId === notification.id && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary-500" />}
                </span>
                <span className="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-300">{notification.message}</span>
                <span className="mt-2 block text-[11px] text-slate-400">{formatDate(notification.createdAt)}</span>
              </span>
              {!notification.isRead && <span className="mt-1 shrink-0 text-red-600"><Check className="h-4 w-4" /></span>}
            </button>)}
        </div>

        <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-700">
          <button type="button" onClick={() => { setOpen(false); router.push(pageHref) }} className="block w-full text-center text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300">
            {translate('View all notifications')}
          </button>
        </div>
      </div>}
    </div>
  )
}
