'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  Trash2,
  RefreshCw,
  AlertTriangle,
  Clock,
} from 'lucide-react'

interface TrashedFile {
  id: string
  name: string
  originalName: string
  mimeType: string
  size: string
  trashedAt: string | null
}

function formatSize(bytes: string | number): string {
  const size = Number(bytes)

  if (!Number.isFinite(size) || size < 0) return 'Unknown size'
  if (size === 0) return '0 Bytes'

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(size) / Math.log(1024)),
    units.length - 1,
  )

  return `${(size / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

function formatTimeAgo(date: string | null, translate: (text: string) => string): string {
  if (!date) return translate('Unknown date')

  const timestamp = new Date(date).getTime()
  if (Number.isNaN(timestamp)) return translate('Unknown date')

  const days = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / (1000 * 60 * 60 * 24)),
  )

  if (days === 0) return translate('Today')
  if (days === 1) return translate('1 day ago')
  if (days < 7) return translate('{count} days ago').replace('{count}', String(days))
  if (days < 30) {
    const weeks = Math.floor(days / 7)
    return translate(weeks === 1 ? '1 week ago' : '{count} weeks ago').replace('{count}', String(weeks))
  }

  const months = Math.floor(days / 30)
  return translate(months === 1 ? '1 month ago' : '{count} months ago').replace('{count}', String(months))
}

function getDaysRemaining(date: string | null): number | null {
  if (!date) return null

  const timestamp = new Date(date).getTime()
  if (Number.isNaN(timestamp)) return null

  const elapsed = Date.now() - timestamp
  const daysElapsed = Math.floor(elapsed / (1000 * 60 * 60 * 24))

  return Math.max(0, 30 - daysElapsed)
}

function getFileIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return '📸'
  if (mimeType.startsWith('video/')) return '🎬'
  if (mimeType.startsWith('audio/')) return '🎵'
  if (mimeType.includes('pdf')) return '📕'
  if (mimeType.includes('zip') || mimeType.includes('compressed')) return '📦'
  return '📄'
}

export default function TrashPage() {
  const { translate } = useLanguage()
  const [files, setFiles] = useState<TrashedFile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [emptying, setEmptying] = useState(false)

  const fetchTrash = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/files/trash', {
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load Trash.')
      }

      setFiles(data.files || [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTrash()
  }, [fetchTrash])

  const restoreFile = async (id: string) => {
    try {
      setBusyId(id)

      const response = await fetch(`/api/files/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore' }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to restore file.')
      }

      setFiles((current) => current.filter((file) => file.id !== id))
    } catch (err) {
      alert(translate(err instanceof Error ? err.message : 'Restore failed.'))
    } finally {
      setBusyId(null)
    }
  }

  const deleteFile = async (id: string) => {
    if (!window.confirm(
      translate('Permanently delete this file? This action cannot be undone.'),
    )) {
      return
    }

    try {
      setBusyId(id)

      const response = await fetch(`/api/files/${id}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to delete file.')
      }

      setFiles((current) => current.filter((file) => file.id !== id))
    } catch (err) {
      alert(translate(err instanceof Error ? err.message : 'Delete failed.'))
    } finally {
      setBusyId(null)
    }
  }

  const emptyTrash = async () => {
    if (files.length === 0) return

    if (!window.confirm(
      translate('Permanently delete all {count} trashed files? This cannot be undone.').replace('{count}', String(files.length)),
    )) {
      return
    }

    try {
      setEmptying(true)

      const response = await fetch('/api/files/trash', {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to empty Trash.')
      }

      await fetchTrash()

      if (data.failedCount > 0) {
        alert(translate(data.message))
      }
    } catch (err) {
      alert(translate(err instanceof Error ? err.message : 'Empty Trash failed.'))
    } finally {
      setEmptying(false)
    }
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('Trash')}
          </h1>

          <p className="text-muted text-sm">
            {translate('{count} {itemLabel} · Auto-deleted after 30 days')
              .replace('{count}', String(files.length))
              .replace('{itemLabel}', translate(files.length === 1 ? 'item' : 'items'))}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchTrash}
            disabled={loading || emptying}
            title={translate('Refresh Trash')}
            className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            />
          </button>

          {files.length > 0 && (
            <button
              onClick={emptyTrash}
              disabled={emptying || loading}
              className="inline-flex items-center gap-2 text-sm text-red-500 hover:underline disabled:opacity-50"
            >
              {emptying ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {translate(emptying ? 'Emptying...' : 'Empty Trash')}
            </button>
          )}
        </div>
      </div>

      {/* Notice */}
      <div className="card bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 flex items-start gap-3">
        <AlertTriangle className="h-4 w-4 text-yellow-500 flex-shrink-0 mt-0.5" />

        <p className="text-sm text-yellow-700 dark:text-yellow-400">
          {translate('Files in Trash are scheduled for permanent deletion after 30 days.')} {translate('Restore files before they expire.')}
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="card py-12 text-center">
          <RefreshCw className="h-7 w-7 animate-spin text-primary-500 mx-auto" />
          <p className="text-sm text-muted mt-3">{translate('Loading your Trash...')}</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="card p-6 text-center">
          <p className="text-sm text-red-500">{translate(error)}</p>
          <button
            onClick={fetchTrash}
            className="mt-3 text-sm text-primary-600 hover:underline"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && files.length === 0 && (
        <div className="card text-center py-12">
          <Trash2 className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="font-medium text-slate-700 dark:text-slate-300">
            {translate('Trash is empty')}
          </p>
          <p className="text-sm text-muted mt-1">
            {translate('Deleted files will appear here')}
          </p>
        </div>
      )}

      {/* Files */}
      {!loading && !error && files.length > 0 && (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
                <tr>
                  <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">
                    {translate('Name')}
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden sm:table-cell">
                    {translate('Size')}
                  </th>
                  <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">
                    {translate('Deleted')}
                  </th>
                  <th className="p-4" />
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                {files.map((file) => {
                  const daysRemaining = getDaysRemaining(file.trashedAt)
                  const busy = busyId === file.id

                  return (
                    <tr
                      key={file.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl">
                            {getFileIcon(file.mimeType)}
                          </span>

                          <div className="min-w-0">
                            <p className="font-medium text-slate-600 dark:text-slate-400 truncate">
                              {file.originalName || file.name}
                            </p>

                            {daysRemaining !== null && (
                              <p className={`text-xs mt-1 ${
                                daysRemaining <= 5
                                  ? 'text-red-500'
                                  : 'text-slate-400'
                              }`}>
                                {daysRemaining === 0
                                  ? translate('Scheduled for cleanup')
                                  : translate('{days} days remaining').replace('{days}', String(daysRemaining))}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="p-4 text-muted hidden sm:table-cell">
                        {translate(formatSize(file.size))}
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-muted text-xs">
                          <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                          {formatTimeAgo(file.trashedAt, translate)}
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-3 justify-end">
                          <button
                            onClick={() => restoreFile(file.id)}
                            disabled={busy || emptying}
                            className="inline-flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {translate('Restore')}
                          </button>

                          <button
                            onClick={() => deleteFile(file.id)}
                            disabled={busy || emptying}
                            className="inline-flex items-center gap-1.5 text-xs text-red-500 hover:underline disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {translate('Delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
