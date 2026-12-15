
'use client'
import { FadeIn, HoverCard } from '@/components/ui/DashboardMotion'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/components/providers/LanguageProvider'
import {
  Users,
  FileText,
  HardDrive,
  XCircle,
  Settings,
  MessageSquare,
  CheckCircle,
  Activity,
  Shield,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'

type AdminStats = {
  totalUsers: number
  activeUsers: number
  suspendedUsers: number
  verifiedUsers: number
  unverifiedUsers: number
  totalFiles: number
  totalStorageUsed: number
  openInquiries: number
  recentUsers: {
    id: string
    name: string | null
    email: string
    createdAt: string
    role: string
    isActive: boolean
    emailVerified: string | null
  }[]
}

const numberFormat = new Intl.NumberFormat()

function formatStorage(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`
}

function timeAgo(date: string, translate: (text: string) => string, language: string) {
  const timestamp = new Date(date).getTime()

  if (!Number.isFinite(timestamp)) return translate('Recently')

  const seconds = Math.floor((Date.now() - timestamp) / 1000)

  if (seconds < 0) return translate('Recently')
  if (seconds < 60) return translate('Just now')
  if (seconds < 3600) return `${Math.floor(seconds / 60)} ${translate('minutes ago')}`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} ${translate('hours ago')}`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} ${translate('days ago')}`

  return new Date(date).toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US')
}

function isAdminStats(data: unknown): data is AdminStats {
  if (!data || typeof data !== 'object') return false

  const value = data as Record<string, unknown>

  const numericFields = [
    'totalUsers',
    'activeUsers',
    'suspendedUsers',
    'verifiedUsers',
    'unverifiedUsers',
    'totalFiles',
    'totalStorageUsed',
    'openInquiries',
  ]

  return (
    numericFields.every(
      (field) =>
        typeof value[field] === 'number' &&
        Number.isFinite(value[field])
    ) &&
    Array.isArray(value.recentUsers)
  )
}

export default function AdminPage() {
  const { translate, language } = useLanguage()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      // Correct endpoint: this API returns admin dashboard statistics.
      const response = await fetch('/api/admin/stats', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      })

      const responseText = await response.text()

      let data: unknown = {}

      if (responseText.trim()) {
        try {
          data = JSON.parse(responseText)
        } catch {
          console.error('Invalid admin statistics response:', responseText)
          throw new Error('The server returned an invalid response.')
        }
      }

      if (!response.ok) {
        const errorData =
          data && typeof data === 'object'
            ? (data as Record<string, unknown>)
            : {}

        if (response.status === 401) {
          throw new Error('Your session has expired. Please sign in again.')
        }

        if (response.status === 403) {
          throw new Error('You do not have permission to access this dashboard.')
        }

        throw new Error(
          typeof errorData.error === 'string'
            ? errorData.error
            : `Request failed (${response.status}).`
        )
      }

      if (!isAdminStats(data)) {
        throw new Error('The server returned incomplete dashboard statistics.')
      }

      setStats(data)
    } catch (err) {
      console.error('Admin dashboard loading error:', err)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load dashboard information.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStats()
  }, [loadStats])

  const statCards = stats
    ? [
{
  label: 'Total Users',
  value: numberFormat.format(stats.totalUsers),
  icon: Users,
  color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  detail: translate('{count} verified').replace('{count}', numberFormat.format(stats.verifiedUsers)),
  href: '/admin/users',
},
{
  label: 'Active Users',
  value: numberFormat.format(stats.activeUsers),
  icon: CheckCircle,
  color: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
  detail: translate('{percent}% of users').replace('{percent}', String(stats.totalUsers ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0)),
  href: '/admin/users',
},
{
  label: 'Total Files',
  value: numberFormat.format(stats.totalFiles),
  icon: FileText,
  color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  detail: 'Active files',
  href: '/admin/storage',
},
{
  label: 'Storage Used',
  value: formatStorage(stats.totalStorageUsed),
  icon: HardDrive,
  color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
  detail: 'Recorded file sizes',
  href: '/admin/storage',
},
{
  label: 'Suspended',
  value: numberFormat.format(stats.suspendedUsers),
  icon: XCircle,
  color: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  detail: 'Inactive accounts',
  href: '/admin/users',
},
{
  label: 'Open Inquiries',
  value: numberFormat.format(stats.openInquiries),
  icon: MessageSquare,
  color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400',
  detail: 'Awaiting response',
  href: '/admin/support',
},
      ]
    : []

  const quickActions = [
    { label: 'Manage Users', href: '/admin/users', icon: Users },
    { label: 'Support Tickets', href: '/admin/support', icon: MessageSquare },
    { label: 'Storage Stats', href: '/admin/storage', icon: HardDrive },
    { label: 'Audit Logs', href: '/admin/audit-logs', icon: Shield },
    { label: 'System Health', href: '/admin/system-health', icon: Activity },
    { label: 'Site Settings', href: '/admin/settings', icon: Settings },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('Admin Dashboard')}
          </h1>
          <p className="text-muted text-sm">
            {translate('Real-time platform overview and management')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg bg-green-100 px-3 py-1.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
            <Activity className="h-3.5 w-3.5" />
            {translate('System Online')}
          </div>

          <button
            type="button"
            onClick={() => void loadStats()}
            disabled={loading}
            title={translate('Refresh statistics')}
            aria-label={translate('Refresh statistics')}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-700"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            />
          </button>

          <Link
            href="/admin/settings"
            title={translate('Admin settings')}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />

          <div className="flex-1">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">
              {translate('Dashboard data could not be loaded')}
            </p>

            <p className="mt-1 text-sm text-red-600 dark:text-red-300">
              {translate(error)}
            </p>

            <button
              type="button"
              onClick={() => void loadStats()}
              disabled={loading}
              className="mt-2 text-sm font-medium underline disabled:opacity-50"
            >
              {translate(loading ? 'Retrying...' : 'Try again')}
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && !stats ? (
        <div className="card p-8 text-center text-muted">
          <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin" />
          {translate('Loading real database statistics...')}
        </div>
      ) : stats ? (
        <>
         {/* Statistics cards */}
<div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
  {statCards.map(
    ({ label, value, icon: Icon, color, detail, href }, index) => (
      <FadeIn key={label} delay={index * 0.07}>
        <HoverCard>
          <Link
            href={href}
              aria-label={translate('View {label}').replace('{label}', translate(label))}
            className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <div className="card h-full cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary-300 dark:hover:border-primary-700">
              <div
                className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${color}`}
              >
                <Icon className="h-4.5 w-4.5" />
              </div>

              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {value}
              </p>

              <p className="text-xs text-muted">{translate(label)}</p>

              <p className="mt-0.5 text-xs text-slate-400">
                {translate(detail)}
              </p>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                <span className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {translate('View details')}
                </span>

                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </div>
            </div>
          </Link>
        </HoverCard>
      </FadeIn>
    )
  )}
</div>
          {/* Dashboard content */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent registrations */}
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 dark:text-white">
                  {translate('Recent Registrations')}
                </h2>

                <Link
                  href="/admin/users"
                  className="text-xs text-primary-600 hover:underline dark:text-primary-400"
                >
                  {translate('View all')}
                </Link>
              </div>

              <div className="space-y-2">
                {stats.recentUsers.length === 0 ? (
                  <p className="py-4 text-sm text-muted">
                    {translate('No registered users found.')}
                  </p>
                ) : (
                  stats.recentUsers.map((user) => {
                    const displayName = user.name || user.email

                    const initials = displayName
                      .trim()
                      .split(/\s+/)
                      .map((part) => part[0] || '')
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()

                    return (
                      <div
                        key={user.id}
                        className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-slate-700/50"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-navy-600 text-xs font-bold text-white">
                          {initials}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                            {displayName}
                          </p>

                          <p className="truncate text-xs text-muted">
                            {user.email} · {timeAgo(user.createdAt, translate, language)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              user.isActive ? 'bg-green-500' : 'bg-red-400'
                            }`}
                          />

                          <span
                            className={`text-xs ${
                              user.emailVerified
                                ? 'text-green-600 dark:text-green-400'
                                : 'text-yellow-600 dark:text-yellow-400'
                            }`}
                          >
                            {user.emailVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Quick actions */}
            <div className="card space-y-4">
              <h2 className="font-bold text-slate-900 dark:text-white">
                {translate('Quick Actions')}
              </h2>

              <div className="grid grid-cols-2 gap-3">
                {quickActions.map(({ label, href, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-3 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/50"
                  >
                    <Icon className="h-4 w-4 text-primary-600 dark:text-primary-400" />

                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {label}
                    </span>
                  </Link>
                ))}
              </div>

              {/* Database statistics */}
              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-700/50">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {translate('Database Statistics')}
                </p>

                {[
                  { label: 'Users', value: stats.totalUsers },
                  { label: 'Files', value: stats.totalFiles },
                  { label: 'Inquiries', value: stats.openInquiries },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between">
                    <span className="text-xs text-muted">
                      {item.label}
                    </span>

                    <span className="text-xs font-medium text-green-500">
                      {numberFormat.format(item.value)} loaded
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : !error ? (
        <div className="card p-8 text-center text-muted">
          {translate('No dashboard information is available.')}
        </div>
      ) : null}
    </div>
  )
}
