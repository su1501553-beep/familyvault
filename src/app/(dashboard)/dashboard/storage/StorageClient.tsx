
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import { RefreshCw, HardDrive, Image, Video, FileText, Music, Archive, Folder } from 'lucide-react'

interface StorageData {
  used: string
  quota: string
  available: string
  percentage: number
  breakdown: {
    images: string
    videos: string
    documents: string
    audio: string
    archives: string
    other: string
  }
}

const categories = [
  { key: 'images', label: 'Images', icon: Image },
  { key: 'videos', label: 'Videos', icon: Video },
  { key: 'documents', label: 'Documents', icon: FileText },
  { key: 'audio', label: 'Music', icon: Music },
  { key: 'archives', label: 'Archives', icon: Archive },
  { key: 'other', label: 'Other files', icon: Folder },
] as const

function formatBytes(value: string) {
  const bytes = Number(value)

  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`
}

export default function StorageClient() {
  const { translate } = useLanguage()
  const [storage, setStorage] = useState<StorageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStorage = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/files/storage', {
        method: 'GET',
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load storage.')
      }

      if (!data.storage) {
        throw new Error('Storage information was not returned.')
      }

      setStorage(data.storage)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStorage()
  }, [loadStorage])

  if (loading && !storage) {
    return <div className="p-6 text-muted">{translate('Loading storage information...')}</div>
  }

  if (error && !storage) {
    return (
      <div className="card p-6">
        <p className="text-red-500 mb-4">{translate(error)}</p>
        <button onClick={loadStorage} className="btn-primary">
          {translate('Try again')}
        </button>
      </div>
    )
  }

  if (!storage) return null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{translate('Storage')}</h1>
          <p className="text-muted mt-1">{translate('Manage your storage usage.')}</p>
        </div>

        <button
          onClick={loadStorage}
          disabled={loading}
          className="btn-primary flex items-center gap-2"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          {translate('Refresh')}
        </button>
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <HardDrive size={28} />
          <h2 className="text-lg font-semibold">{translate('Storage overview')}</h2>
        </div>

        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <p className="text-muted text-sm">{translate('Used storage')}</p>
            <p className="text-2xl font-bold">{formatBytes(storage.used)}</p>
          </div>
          <div>
            <p className="text-muted text-sm">{translate('Total storage')}</p>
            <p className="text-xl font-semibold">{formatBytes(storage.quota)}</p>
          </div>
          <div>
            <p className="text-muted text-sm">{translate('Available')}</p>
            <p className="text-xl font-semibold">{formatBytes(storage.available)}</p>
          </div>
        </div>

        <div className="h-3 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${Math.min(100, Math.max(0, storage.percentage))}%` }}
          />
        </div>

        <p className="text-muted text-sm">
          {storage.percentage.toFixed(1)}% {translate('of your storage used')}
        </p>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">{translate('Storage breakdown')}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((category) => {
            const Icon = category.icon

            return (
              <div key={category.key} className="card p-5">
                <div className="flex items-center gap-3 mb-3">
                  <Icon size={22} />
                  <span className="font-medium">{translate(category.label)}</span>
                </div>

                <p className="text-xl font-semibold">
                  {formatBytes(storage.breakdown[category.key])}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {error && <p className="text-amber-600 text-sm">{translate(error)}</p>}
    </div>
  )
}
