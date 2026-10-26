'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bell, Check, CheckCheck, Loader2 } from 'lucide-react'
import { cn } from '../../../../lib/utils'

type Notification = { id: string; type: string; title: string; message: string; createdAt: string; isRead: boolean }

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async () => {
    setError('')
    try {
      const response = await fetch('/api/notifications')
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to load notifications.')
      setNotifications(result.notifications)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadNotifications() }, [loadNotifications])

  const updateReadStatus = async (payload: { id?: string; markAllRead?: boolean }) => {
    setWorking(true)
    setError('')
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to update notifications.')
      setNotifications(current => current.map(item =>
        payload.markAllRead || item.id === payload.id ? { ...item, isRead: true } : item,
      ))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update notifications.')
    } finally {
      setWorking(false)
    }
  }

  const unread = notifications.filter(n => !n.isRead).length

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
          <p className="text-muted text-sm">{unread} unread</p>
        </div>
        {unread > 0 && (
          <button onClick={() => void updateReadStatus({ markAllRead: true })} disabled={working} className="inline-flex items-center gap-2 text-sm text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50">
            {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
            Mark all as read
          </button>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {loading && <div className="card text-sm text-muted">Loading notifications…</div>}
      <div className="space-y-2">
        {!loading && notifications.length === 0 ? (
          <div className="card text-center py-12">
            <Bell className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-muted">No notifications yet</p>
          </div>
        ) : !loading && (
          notifications.map(({ id, title, message, createdAt, isRead }) => (
            <div key={id} className={cn('card flex items-start gap-3 p-4 transition-colors', !isRead && 'border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/10')}>
              <Bell className="h-5 w-5 text-primary-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{title}</p>
                  {!isRead && <span className="w-2 h-2 bg-primary-500 rounded-full" />}
                </div>
                <p className="text-sm text-muted mt-0.5">{message}</p>
                <p className="text-xs text-slate-400 mt-1">{new Date(createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {!isRead && (
                  <button onClick={() => void updateReadStatus({ id })} disabled={working} className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20" title="Mark as read">
                    <Check className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
