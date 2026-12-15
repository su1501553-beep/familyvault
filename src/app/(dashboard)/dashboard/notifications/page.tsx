
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  RefreshCw,
  Inbox,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'

type Notification = {
  id: string
  type: string
  title: string
  message: string
  createdAt: string
  isRead: boolean
}

type NotificationsResponse = {
  notifications?: Notification[]
  error?: string
}

type UpdateResponse = {
  error?: string
}

export default function NotificationsPage() {
  const { translate, language } = useLanguage()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/notifications', {
        method: 'GET',
        cache: 'no-store',
      })

      const result: NotificationsResponse = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to load notifications.')
      }

      setNotifications(
        Array.isArray(result.notifications)
          ? result.notifications
          : [],
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load notifications.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  const updateReadStatus = async (payload: {
    id?: string
    markAllRead?: boolean
  }) => {
    if (working) return

    setWorking(true)
    setError('')

    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const result: UpdateResponse = await response.json()

      if (!response.ok) {
        throw new Error(
          result.error ?? 'Unable to update notifications.',
        )
      }

      setNotifications(current =>
        current.map(item =>
          payload.markAllRead || item.id === payload.id
            ? { ...item, isRead: true }
            : item,
        ),
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update notifications.',
      )
    } finally {
      setWorking(false)
    }
  }

  const unread = notifications.filter(item => !item.isRead).length

  const formatDate = (date: string) => {
    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
      return translate('Date unavailable')
    }

    return parsedDate.toLocaleString(language === 'am' ? 'am-ET' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-100 bg-violet-100 text-violet-600 dark:border-violet-900/60 dark:bg-violet-900/40 dark:text-violet-400">
            <Bell className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {translate('Notifications')}
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {translate('Stay updated with your FamilyVault activity.')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-700 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300">
            <span className="h-2 w-2 rounded-full bg-violet-500" />
            {unread} unread
          </span>

          <button
            type="button"
            onClick={() => void loadNotifications()}
            disabled={loading || working}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw
              className={cn(
                'h-4 w-4',
                loading && 'animate-spin',
              )}
            />
            {translate('Refresh')}
          </button>

          {unread > 0 && (
            <button
              type="button"
              onClick={() =>
                void updateReadStatus({ markAllRead: true })
              }
              disabled={working || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {working ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              {translate('Mark all as read')}
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/60 dark:bg-red-950/30 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-red-700 dark:text-red-300">
            {translate(error)}
          </p>

          <button
            type="button"
            onClick={() => void loadNotifications()}
            disabled={loading}
            className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-50 dark:text-red-300"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {/* Notification Summary */}
      {!loading && notifications.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-violet-100 bg-violet-50 p-4 dark:border-violet-900/60 dark:bg-violet-950/30">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/50 dark:text-violet-400">
                <Bell className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm text-violet-700 dark:text-violet-300">
                  {translate('Total notifications')}
                </p>
                <p className="text-xl font-bold text-violet-900 dark:text-white">
                  {notifications.length.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400">
                <Inbox className="h-5 w-5" />
              </div>

              <div>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {translate('Unread notifications')}
                </p>
                <p className="text-xl font-bold text-blue-900 dark:text-white">
                  {unread.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {translate('All Notifications')}
          </h2>

          {!loading && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {translate('{count} total').replace('{count}', String(notifications.length))}
            </span>
          )}
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="rounded-2xl border border-violet-100 bg-violet-50/70 px-4 py-12 text-center dark:border-violet-900/50 dark:bg-violet-950/20">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-violet-500" />
            <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              {translate('Loading your notifications...')}
            </p>
          </div>
        ) : notifications.length === 0 ? (
          /* Empty State */
          <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 px-4 py-14 text-center dark:border-violet-900/60 dark:bg-violet-950/20">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-500 dark:bg-violet-900/40 dark:text-violet-400">
              <Bell className="h-8 w-8" />
            </div>

            <h3 className="mt-4 text-lg font-bold text-slate-800 dark:text-white">
              {translate("You're all caught up!")}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {translate("You don't have any notifications right now.")} {translate("We'll let you know when there's something new.")}
            </p>

            <button
              type="button"
              onClick={() => void loadNotifications()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-2 text-sm font-semibold text-violet-700 transition-colors hover:bg-violet-50 dark:border-violet-800 dark:bg-slate-800 dark:text-violet-300 dark:hover:bg-violet-950/40"
            >
              <RefreshCw className="h-4 w-4" />
              {translate('Refresh notifications')}
            </button>
          </div>
        ) : (
          /* Notification Cards */
          <div className="space-y-3">
            {notifications.map(
              ({ id, title, message, createdAt, isRead }) => (
                <article
                  key={id}
                  className={cn(
                    'group flex items-start gap-3 rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:gap-4',
                    isRead
                      ? 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                      : 'border-violet-200 bg-violet-50/80 hover:border-violet-300 dark:border-violet-900/60 dark:bg-violet-950/30 dark:hover:border-violet-800',
                  )}
                >
                  <div
                    className={cn(
                      'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl',
                      isRead
                        ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        : 'bg-violet-100 text-violet-600 dark:bg-violet-900/50 dark:text-violet-400',
                    )}
                  >
                    <Bell className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={cn(
                          'text-sm font-semibold',
                          isRead
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-violet-900 dark:text-white',
                        )}
                      >
                        {title}
                      </h3>

                      {!isRead && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
                          {translate('New')}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {message}
                    </p>

                    <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                      {formatDate(createdAt)}
                    </p>
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateReadStatus({ id })
                      }
                      disabled={working}
                      title={translate('Mark as read')}
                      aria-label={`${translate('Mark')} ${title} ${translate('as read')}`}
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-violet-200 bg-white text-violet-600 transition-colors hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-400 dark:hover:bg-violet-900/60"
                    >
                      {working ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                    </button>
                  )}

                  {isRead && (
                    <div
                      title={translate('Already read')}
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-emerald-500"
                    >
                      <CheckCheck className="h-5 w-5" />
                    </div>
                  )}
                </article>
              ),
            )}
          </div>
        )}
      </section>
    </div>
  )
}
