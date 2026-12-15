
'use client'
import { useLanguage } from '@/components/providers/LanguageProvider'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Check,
  CheckCheck,
  RefreshCw,
  Inbox,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react'

interface AdminNotification {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  link: string | null
  createdAt: string
}

export default function AdminNotificationsPage() {

 
  const router = useRouter()
const { translate, language } = useLanguage()
  const [notifications, setNotifications] = useState<
    AdminNotification[]
  >([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const loadNotifications = useCallback(async () => {
    setError('')

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'GET',
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error(
          response.status === 403
            ? 'You do not have permission to view these notifications.'
            : 'Unable to load notifications.'
        )
      }

      const data = await response.json()

      setNotifications(data.notifications ?? [])
      setUnreadCount(data.unreadCount ?? 0)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  const markAsRead = async (
    notification: AdminNotification
  ) => {
    if (notification.isRead) {
      if (notification.link?.startsWith('/')) {
        router.push(notification.link)
      }
      return
    }

    setUpdating(true)

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: notification.id,
        }),
      })

      if (!response.ok) {
        throw new Error('Could not update this notification.')
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, isRead: true }
            : item
        )
      )

      setUnreadCount((current) => Math.max(0, current - 1))

      if (notification.link?.startsWith('/')) {
        router.push(notification.link)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      )
    } finally {
      setUpdating(false)
    }
  }

  const markAllAsRead = async () => {
    if (unreadCount === 0) return

    setUpdating(true)
    setError('')

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          markAllRead: true,
        }),
      })

      if (!response.ok) {
        throw new Error('Could not mark all notifications as read.')
      }

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
        }))
      )

      setUnreadCount(0)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      )
    } finally {
      setUpdating(false)
    }
  }

  const formatDate = (date: string) => {
    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return ''

    return parsedDate.toLocaleString(
  language === 'am' ? 'am-ET' : 'en-US'
)
  }

  const filteredNotifications = notifications.filter(
    (notification) =>
      filter === 'all' || !notification.isRead
  )

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
            <Bell className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
             {translate('Notifications')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
             {translate('Monitor important FamilyVault events.')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadNotifications()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            {translate('Refresh')}
          </button>

          <button
            type="button"
            onClick={() => void markAllAsRead()}
            disabled={updating || unreadCount === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            {translate('Mark all as read')}
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {translate('Total notifications')}
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {notifications.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {translate('Unread notifications')}
          </p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            {unreadCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filter === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {translate('All')} ({notifications.length})
          </button>

          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filter === 'unread'
                ? 'bg-primary-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {translate('Unread')} ({unreadCount})
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {translate(error)}
        </div>
      )}

      {/* Notification list */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <RefreshCw className="h-7 w-7 animate-spin text-primary-600" />
            <p className="text-sm text-slate-500">
              {translate('Loading notifications...')}
            </p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Inbox className="h-12 w-12 text-slate-300 dark:text-slate-600" />

            <h3 className="font-semibold text-slate-800 dark:text-slate-200">
              {filter === 'unread'
                ? translate('No unread notifications')
                : translate('No notifications yet')}
            </h3>

            <p className="text-sm text-slate-500">
              {translate('New administrator alerts will appear here.')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredNotifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                disabled={updating}
                onClick={() => void markAsRead(notification)}
                className={`flex w-full items-start gap-4 px-5 py-5 text-left transition-colors hover:bg-slate-50 disabled:opacity-60 dark:hover:bg-slate-700/40 ${
                  !notification.isRead
                    ? 'bg-red-50/50 dark:bg-red-900/10'
                    : ''
                }`}
              >
                <div
                  className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    notification.isRead
                      ? 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                      : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                  }`}
                >
                  <Bell className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {translate(notification.title)}
                    </h3>

                    {!notification.isRead && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-900/40 dark:text-red-300">
                        {translate('NEW')}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {translate(notification.message)}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>{formatDate(notification.createdAt)}</span>
                    <span className="rounded bg-slate-100 px-2 py-1 font-medium dark:bg-slate-700">
                      {translate(notification.type.replaceAll('_', ' '))}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 text-slate-400">
                  {notification.isRead ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-red-600 block" />
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Back button */}
      <button
        type="button"
        onClick={() => router.push('/admin')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-primary-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
       {translate('Back to Admin Dashboard')}
      </button>
    </div>
  )
}
