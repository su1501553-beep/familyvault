
'use client'

import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import {
  Search,
  CheckCircle,
  XCircle,
  UserCheck,
  UserX,
  Shield,
  MoreVertical,
  Eye,
  Ban,
  UserCog,
  HardDrive,
  X,
  RefreshCw,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'
import { useLanguage } from '@/components/providers/LanguageProvider'

type User = {
  id: string
  name: string
  email: string
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN'
  isActive: boolean
  emailVerified: string | null
  storageUsed: string
  storageQuota: string
  createdAt: string
  lastLoginAt: string | null
}

type UserDetails = User & {
  username: string | null
  avatarUrl: string | null
  updatedAt: string
  _count: {
    files: number
    folders: number
    notifications: number
  }
}

function formatBytes(bytes: string | number) {
  const value = Number(bytes)

  if (!Number.isFinite(value) || value <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  )

  return `${(value / Math.pow(1024, index)).toFixed(1)} ${units[index]}`
}

function formatDate(date: string | null, language: string, translate: (text: string) => string) {
  if (!date) return translate('Never')

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) return translate('Never')

  return parsed.toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US')
}

export default function AdminUsersPage() {
  const { translate, language } = useLanguage()
  // Read global search from the Admin Header URL.
  const searchParams = useSearchParams()
  const globalSearch = searchParams.get('search') ?? ''

  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState(globalSearch)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [selectedMenu, setSelectedMenu] = useState<string | null>(null)
  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  // Synchronize the search input when the Admin Header changes the URL.
  useEffect(() => {
    setSearch(globalSearch)
    setPage(1)
  }, [globalSearch])

  // Load users using the current input and page.
  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const params = new URLSearchParams({
        page: String(page),
        search: search.trim(),
      })

      const response = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load users')
      }

      setUsers(Array.isArray(data.users) ? data.users : [])
      setTotal(Number(data.total) || 0)
      setPages(Math.max(1, Number(data.pages) || 1))
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load users'
      )
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [page, search])

  // Debounce searching to avoid sending a request on every keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadUsers()
    }, 300)

    return () => window.clearTimeout(timer)
  }, [loadUsers])

  const openDetails = async (id: string) => {
    setSelectedMenu(null)
    setDetailsLoading(true)
    setSelectedUser(null)

    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load user details')
      }

      setSelectedUser(data.user)
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Unable to load user details'
      )
    } finally {
      setDetailsLoading(false)
    }
  }

  const updateUser = async (
    id: string,
    changes: Record<string, unknown>
  ) => {
    setSaving(true)
    setSelectedMenu(null)
    setNotice('')

    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(changes),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to update user')
      }

      setNotice('User updated successfully.')

      await loadUsers()

      if (selectedUser?.id === id) {
        await openDetails(id)
      }
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Unable to update user'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleStatus = (user: User) => {
    const action = user.isActive ? 'suspend' : 'activate'

    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
      setSelectedMenu(null)
      return
    }

    updateUser(user.id, {
      isActive: !user.isActive,
    })
  }

  const handleRole = (user: User) => {
    if (user.role === 'SUPER_ADMIN') {
      setNotice('SUPER_ADMIN role cannot be changed here.')
      setSelectedMenu(null)
      return
    }

    const newRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN'

    if (
      !window.confirm(`Change ${user.name}'s role to ${newRole}?`)
    ) {
      setSelectedMenu(null)
      return
    }

    updateUser(user.id, {
      role: newRole,
    })
  }

  const handleQuota = (user: User) => {
    const currentGB = (
      Number(user.storageQuota) / 1024 ** 3
    ).toFixed(1)

    const input = window.prompt(
      `Enter the new storage quota for ${user.name} in GB:`,
      currentGB
    )

    if (input === null) {
      setSelectedMenu(null)
      return
    }

    const gb = Number(input)

    if (!Number.isFinite(gb) || gb <= 0 || gb > 1024) {
      setNotice('Enter a valid quota between 0 and 1024 GB.')
      setSelectedMenu(null)
      return
    }

    const bytes = BigInt(Math.round(gb * 1024 ** 3)).toString()

    updateUser(user.id, {
      storageQuota: bytes,
    })
  }

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('User Management')}
          </h1>

          <p className="text-sm text-muted mt-1">
            {translate('Manage registered accounts and permissions.')}
          </p>
        </div>

        <div className="text-sm text-muted">
          {total} total users
        </div>
      </div>

      {/* Notification */}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-100 dark:bg-slate-800 p-3 text-sm">
          <span>{translate(notice)}</span>

          <button
            onClick={() => setNotice('')}
            aria-label={translate('Dismiss message')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search and refresh */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

          <input
            type="search"
            placeholder={translate('Search by name or email...')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            aria-label={translate('Search users by name or email')}
            className="input-field pl-10 py-2"
          />
        </div>

        <button
          onClick={() => loadUsers()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm disabled:opacity-50"
        >
          <RefreshCw
            className={cn('h-4 w-4', loading && 'animate-spin')}
          />
          {translate('Refresh')}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-600 dark:text-red-400">
          {translate(error)}

          <button
            onClick={() => loadUsers()}
            className="ml-3 underline"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {/* Users table */}
      <div className="card overflow-visible p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
              <tr>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase">
                  {translate('User')}
                </th>

                <th className="text-left p-4 text-xs font-semibold text-muted uppercase hidden md:table-cell">
                  {translate('Role')}
                </th>

                <th className="text-left p-4 text-xs font-semibold text-muted uppercase hidden lg:table-cell">
                  {translate('Storage')}
                </th>

                <th className="text-left p-4 text-xs font-semibold text-muted uppercase">
                  {translate('Status')}
                </th>

                <th className="text-left p-4 text-xs font-semibold text-muted uppercase hidden xl:table-cell">
                  {translate('Joined')}
                </th>

                <th className="p-4" />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted">
                    {translate('Loading users...')}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted">
                    {search.trim()
                      ? `No users found matching "${search}".`
                      : 'No users found.'}
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const used = Number(user.storageUsed)
                  const quota = Number(user.storageQuota)

                  const percentage =
                    quota > 0
                      ? Math.min(100, (used / quota) * 100)
                      : 0

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {user.name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)}
                          </div>

                          <div>
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                              {user.name}
                            </p>

                            <p className="text-xs text-muted">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 hidden md:table-cell">
                        <span
                          className={cn(
                            'badge text-xs',
                            user.role === 'ADMIN' ||
                              user.role === 'SUPER_ADMIN'
                              ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                          )}
                        >
                          {(user.role === 'ADMIN' ||
                            user.role === 'SUPER_ADMIN') && (
                            <Shield className="h-3 w-3" />
                          )}

                          {user.role}
                        </span>
                      </td>

                      <td className="p-4 hidden lg:table-cell">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {formatBytes(user.storageUsed)} /{' '}
                          {formatBytes(user.storageQuota)}
                        </p>

                        <div className="h-1 bg-slate-100 dark:bg-slate-700 rounded-full mt-1 w-24">
                          <div
                            className="h-full bg-primary-500 rounded-full"
                            style={{
                              width: `${percentage}%`,
                            }}
                          />
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            {user.isActive ? (
                              <UserCheck className="h-3.5 w-3.5 text-green-500" />
                            ) : (
                              <UserX className="h-3.5 w-3.5 text-red-400" />
                            )}

                            <span
                              className={cn(
                                'text-xs',
                                user.isActive
                                  ? 'text-green-600 dark:text-green-400'
                                  : 'text-red-500'
                              )}
                            >
                              {user.isActive ? 'Active' : 'Suspended'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {user.emailVerified ? (
                              <CheckCircle className="h-3 w-3 text-green-500" />
                            ) : (
                              <XCircle className="h-3 w-3 text-yellow-500" />
                            )}

                            <span className="text-xs text-muted">
                              {user.emailVerified
                                ? 'Verified'
                                : 'Unverified'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 text-muted text-xs hidden xl:table-cell">
                        {formatDate(user.createdAt, language, translate)}
                      </td>

                      <td className="p-4 relative">
                        <button
                          onClick={() =>
                            setSelectedMenu(
                              selectedMenu === user.id
                                ? null
                                : user.id
                            )
                          }
                          aria-label={translate('Actions for {name}').replace('{name}', user.name)}
                          aria-expanded={selectedMenu === user.id}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600 hover:text-slate-600"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {selectedMenu === user.id && (
                          <div className="absolute right-8 top-8 z-30 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl py-1">
                            <button
                              onClick={() => openDetails(user.id)}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
                            >
                              <Eye className="h-4 w-4" />
                              {translate('View Details')}
                            </button>

                            <button
                              onClick={() => handleStatus(user)}
                              disabled={saving}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
                            >
                              <Ban className="h-4 w-4" />

                              {user.isActive
                                ? 'Suspend Account'
                                : 'Activate Account'}
                            </button>

                            <button
                              onClick={() => handleRole(user)}
                              disabled={saving}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
                            >
                              <UserCog className="h-4 w-4" />
                              {translate('Change Role')}
                            </button>

                            <button
                              onClick={() => handleQuota(user)}
                              disabled={saving}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
                            >
                              <HardDrive className="h-4 w-4" />
                              {translate('Change Storage Quota')}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">
          Page {page} of {pages}
        </span>

        <div className="flex gap-2">
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 disabled:opacity-40"
          >
            {translate('Previous')}
          </button>

          <button
            disabled={page >= pages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 disabled:opacity-40"
          >
            {translate('Next')}
          </button>
        </div>
      </div>

      {/* User details modal */}
      {(detailsLoading || selectedUser) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {translate('User Details')}
              </h2>

              <button
                onClick={() => {
                  setSelectedUser(null)
                  setDetailsLoading(false)
                }}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={translate('Close details')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailsLoading ? (
              <p className="text-sm text-muted">
                {translate('Loading user details...')}
              </p>
            ) : selectedUser ? (
              <div className="space-y-4 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {selectedUser.name}
                  </p>

                  <p className="text-muted">
                    {selectedUser.email}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-muted">{translate('Role')}</p>
                    <p className="font-medium">{selectedUser.role}</p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Account status')}</p>
                    <p className="font-medium">
                      {translate(selectedUser.isActive ? 'Active' : 'Suspended')}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Email verification')}</p>
                    <p className="font-medium">
                      {selectedUser.emailVerified
                        ? translate('Verified')
                        : translate('Unverified')}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Joined')}</p>
                    <p className="font-medium">
                      {formatDate(selectedUser.createdAt, language, translate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Last login')}</p>
                    <p className="font-medium">
                      {formatDate(selectedUser.lastLoginAt, language, translate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Last updated')}</p>
                    <p className="font-medium">
                      {formatDate(selectedUser.updatedAt, language, translate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Storage used')}</p>
                    <p className="font-medium">
                      {formatBytes(selectedUser.storageUsed)}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Storage quota')}</p>
                    <p className="font-medium">
                      {formatBytes(selectedUser.storageQuota)}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Files')}</p>
                    <p className="font-medium">
                      {selectedUser._count.files}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Folders')}</p>
                    <p className="font-medium">
                      {selectedUser._count.folders}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted">{translate('Notifications')}</p>
                    <p className="font-medium">
                      {selectedUser._count.notifications}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
