
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  Share2,
  FileText,
  Folder,
  Link as LinkIcon,
  Users,
  X,
  Copy,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Clock,
} from 'lucide-react'

type ShareItem = {
  id: string
  permission: 'VIEW' | 'CONTRIBUTE' | 'MANAGE'
  createdAt: string
  expiresAt: string | null
  type: 'LINK' | 'FAMILY'
  token: string | null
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

export default function SharedByMeClient() {
  const { translate, language } = useLanguage()
  const [shares, setShares] = useState<ShareItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

const fetchShares = useCallback(async () => {
  setLoading(true)
  setError('')

  try {
    const response = await fetch('/api/share', {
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

  async function handleRevoke(share: ShareItem) {
    const itemName = share.file?.name ?? share.folder?.name ?? 'this item'

    const confirmed = window.confirm(
      translate('Are you sure you want to revoke access to "{item}"?').replace('{item}', itemName)
    )

    if (!confirmed) return

    try {
      setRevokingId(share.id)

      const response = await fetch(
        `/api/share?shareId=${encodeURIComponent(share.id)}`,
        { method: 'DELETE' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to revoke access.')
      }

      setShares((current) =>
        current.filter((item) => item.id !== share.id)
      )
    } catch (err) {
      window.alert(
        translate(err instanceof Error ? err.message : 'Unable to revoke access.')
      )
    } finally {
      setRevokingId(null)
    }
  }

  async function handleCopy(share: ShareItem) {
    if (!share.token) return

    const url = `${window.location.origin}/share/${share.token}`

    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(share.id)

      window.setTimeout(() => {
        setCopiedId((current) =>
          current === share.id ? null : current
        )
      }, 2000)
    } catch {
      window.alert(translate('Unable to copy the link. Please copy it manually.'))
    }
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat(language === 'am' ? 'am-ET' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(date))
  }

  function formatSize(size: string) {
    const bytes = Number(size)

    if (!Number.isFinite(bytes) || bytes < 0) return ''

    if (bytes < 1024) return `${bytes} B`

    const units = ['KB', 'MB', 'GB', 'TB']
    let value = bytes / 1024
    let unitIndex = 0

    while (value >= 1024 && unitIndex < units.length - 1) {
      value /= 1024
      unitIndex++
    }

    return `${value.toFixed(1)} ${units[unitIndex]}`
  }

  function getItemName(share: ShareItem) {
    return share.file?.name ?? share.folder?.name ?? 'Unknown item'
  }

  function getItemIcon(share: ShareItem) {
    if (share.folder) return Folder

    if (share.file?.mimeType.startsWith('image/')) return FileText

    return FileText
  }

  function getRecipient(share: ShareItem) {
    if (share.type === 'FAMILY') {
      return share.family?.name ?? 'Family'
    }

    return 'Anyone with the link'
  }

  function isExpired(share: ShareItem) {
    return share.expiresAt
      ? new Date(share.expiresAt).getTime() < Date.now()
      : false
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Share2 className="h-6 w-6 text-blue-500" />

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {translate('Shared by Me')}
            </h1>
            <p className="text-sm text-muted mt-1">
             {translate("Manage files and folders you've shared.")}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchShares}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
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
            className="mt-2 text-sm font-medium text-red-700 dark:text-red-300 underline"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card py-16 text-center">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted">{translate('Loading your shared items...')}</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && shares.length === 0 && (
        <div className="card text-center py-16">
          <Share2 className="h-12 w-12 text-slate-200 dark:text-slate-600 mx-auto mb-3" />

          <p className="font-medium text-slate-700 dark:text-slate-300">
            {translate("You haven't shared anything yet")}
          </p>

          <p className="text-sm text-muted mt-1">
            {translate('Files and folders you share with family members or through links will appear here.')}
          </p>
        </div>
      )}

      {/* Shared items */}
      {!loading && shares.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">
              {translate('{count} shared {itemLabel}').replace('{count}', String(shares.length)).replace('{itemLabel}', translate(shares.length === 1 ? 'item' : 'items'))}
            </p>
          </div>

          <div className="space-y-3">
            {shares.map((share) => {
              const ItemIcon = getItemIcon(share)
              const expired = isExpired(share)

              return (
                <div
                  key={share.id}
                  className="card flex flex-col gap-4 sm:flex-row sm:items-center"
                >
                  {/* Item information */}
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-900/20">
                      <ItemIcon className="h-6 w-6 text-blue-500" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {getItemName(share)}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {translate(share.folder ? 'Folder' : 'File')}
                        {share.file?.size
                          ? ` · ${formatSize(share.file.size)}`
                          : ''}
                        {' · '}
                        {translate('Shared {date}').replace('{date}', formatDate(share.createdAt))}
                      </p>
                    </div>
                  </div>

                  {/* Recipient and permission */}
                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                        {share.type === 'FAMILY' ? (
                          <Users className="h-3.5 w-3.5" />
                        ) : (
                          <LinkIcon className="h-3.5 w-3.5" />
                        )}

                        <span className="max-w-36 truncate">
                          {getRecipient(share)}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <ShieldCheck className="h-3 w-3" />
                        {translate(share.permission)}
                      </div>
                    </div>

                    {/* Expiration */}
                    {share.expiresAt && (
                      <div className="text-xs text-muted">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {translate(expired ? 'Expired' : 'Expires')}
                        </div>
                        <p className={expired ? 'text-red-500 mt-1' : 'mt-1'}>
                          {formatDate(share.expiresAt)}
                        </p>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      {share.type === 'LINK' && share.token && (
                        <button
                          type="button"
                          onClick={() => handleCopy(share)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20"
                          title={translate('Copy share link')}
                        >
                          {copiedId === share.id ? (
                            <span className="text-xs font-medium text-green-600">
                              {translate('Copied')}
                            </span>
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRevoke(share)}
                        disabled={revokingId === share.id}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 disabled:opacity-50"
                        title={translate('Revoke access')}
                      >
                        {revokingId === share.id ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <X className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
