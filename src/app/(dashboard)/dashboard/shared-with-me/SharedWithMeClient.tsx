
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import { useRouter } from 'next/navigation'
import {
  Share2,
  User,
  Folder,
  FileText,
  Video,
  Image as ImageIcon,
  Music,
  Archive,
  RefreshCw,
  Clock,
  Users,
  Loader2,
} from 'lucide-react'

type ShareItem = {
  id: string
  permission: 'VIEW' | 'CONTRIBUTE' | 'MANAGE'
  createdAt: string
  expiresAt: string | null
  creator: {
    id: string
    name: string
    email: string
    avatarUrl: string | null
  }
  family: {
    id: string
    name: string
  } | null
  file: {
    id: string
    name: string
    originalName: string
    mimeType: string
    size: string
    status: string
  } | null
  folder: {
    id: string
    name: string
  } | null
}

function getItemIcon(share: ShareItem) {
  if (share.folder) return Folder

  const mime = share.file?.mimeType ?? ''

  if (mime.startsWith('video/')) return Video
  if (mime.startsWith('image/')) return ImageIcon
  if (mime.startsWith('audio/')) return Music

  if (
    mime.includes('zip') ||
    mime.includes('compressed') ||
    mime.includes('archive')
  ) {
    return Archive
  }

  return FileText
}

function formatDate(value: string, language: 'en' | 'am') {
  return new Intl.DateTimeFormat(language === 'am' ? 'am-ET' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}

function formatSize(value: string) {
  const bytes = Number(value)

  if (!Number.isFinite(bytes) || bytes < 0) return ''

  if (bytes < 1024) return `${bytes} B`

  const units = ['KB', 'MB', 'GB', 'TB']
  let size = bytes / 1024
  let index = 0

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index++
  }

  return `${size.toFixed(1)} ${units[index]}`
}

export default function SharedWithMeClient() {
  const { translate, language } = useLanguage()
  const router = useRouter()

  const [shares, setShares] = useState<ShareItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openingId, setOpeningId] = useState<string | null>(null)

  const fetchShares = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/share/with-me', {
        method: 'GET',
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load shared items.')
      }

      setShares(data.shares ?? [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchShares()
  }, [fetchShares])

  async function handleOpen(share: ShareItem) {
  const expired =
    share.expiresAt !== null &&
    new Date(share.expiresAt).getTime() < Date.now()

  if (expired || openingId) return

  try {
    setOpeningId(share.id)
    setError('')

    if (share.folder) {
      router.push(
        `/dashboard/files?folderId=${encodeURIComponent(share.folder.id)}`
      )
      return
    }

    if (share.file) {
      const response = await fetch(
        `/api/files/${encodeURIComponent(share.file.id)}/download`,
        {
          method: 'GET',
          cache: 'no-store',
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to open this file.')
      }

      if (!data.url) {
        throw new Error('The download URL was not returned.')
      }

      window.location.assign(data.url)
    }
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Unable to open this shared item.'
    )
  } finally {
    setOpeningId(null)
  }
}

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Share2 className="h-6 w-6 text-green-500" />

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {translate('Shared with Me')}
            </h1>

            <p className="mt-1 text-sm text-muted">
              {translate('Files and folders other members have shared with you.')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchShares}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          />
          {translate('Refresh')}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="card border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/10">
          <p className="text-sm text-red-600 dark:text-red-400">
            {translate(error)}
          </p>

          <button
            type="button"
            onClick={fetchShares}
            className="mt-2 text-sm font-medium underline text-red-700 dark:text-red-300"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card py-16 text-center">
          <RefreshCw className="h-8 w-8 text-green-500 animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted">
            {translate('Loading shared items...')}
          </p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && shares.length === 0 && (
        <div className="card text-center py-16">
          <Share2 className="h-12 w-12 text-slate-200 dark:text-slate-600 mx-auto mb-3" />

          <p className="font-medium text-slate-700 dark:text-slate-300">
            {translate('Nothing shared with you yet')}
          </p>

          <p className="text-sm text-muted mt-1">
            {translate('Files and folders shared with you will appear here.')}
          </p>
        </div>
      )}

      {/* Shared items */}
      {!loading && !error && shares.length > 0 && (
        <>
          <p className="text-sm text-muted">
            {shares.length} shared {shares.length === 1 ? 'item' : 'items'}
          </p>

          <div className="space-y-3">
            {shares.map((share) => {
              const ItemIcon = getItemIcon(share)

              const itemName =
                share.file?.name ??
                share.folder?.name ??
                'Unknown item'

              const expired =
                share.expiresAt !== null &&
                new Date(share.expiresAt).getTime() < Date.now()

              const opening = openingId === share.id

              return (
                <button
                  key={share.id}
                  type="button"
                  disabled={expired || openingId !== null}
                  onClick={() => handleOpen(share)}
                  className="card w-full flex flex-col gap-4 text-left transition-all duration-200 hover:border-green-500 hover:shadow-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:items-center"
                  title={
                    expired
                      ? translate('This share has expired')
                      : share.folder
                        ? translate('Open folder')
                        : translate('Open or download file')
                  }
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-50 dark:bg-green-900/20">
                      {opening ? (
                        <Loader2 className="h-6 w-6 text-green-500 animate-spin" />
                      ) : (
                        <ItemIcon className="h-6 w-6 text-green-500" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {itemName}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <User className="h-3.5 w-3.5 text-slate-400" />

                        <p className="text-xs text-muted">
                          {translate('Shared by {name}').replace('{name}', share.creator.name)}
                        </p>

                        <span className="text-xs text-muted">
                          · {formatDate(share.createdAt, language)}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-muted">
                          {translate(share.folder ? 'Folder' : 'File')}
                        {share.file?.size
                          ? ` · ${formatSize(share.file.size)}`
                          : ''}
                        {opening ? ` · ${translate('Opening...')}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <div className="text-xs text-muted">
                      <div className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                          {share.family?.name ?? translate('Direct share')}
                      </div>

                      {share.expiresAt && (
                        <div
                          className={`mt-1 flex items-center gap-1 ${
                            expired ? 'text-red-500' : ''
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          {translate(expired ? 'Expired' : 'Expires')}{' '}
                          {formatDate(share.expiresAt, language)}
                        </div>
                      )}
                    </div>

                    <span className="badge bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs">
                      {translate(share.permission)}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
