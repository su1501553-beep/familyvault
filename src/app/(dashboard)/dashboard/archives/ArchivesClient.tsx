'use client'
import { useLanguage } from '@/components/providers/LanguageProvider'
import { useCallback, useEffect, useState } from 'react'
import { Archive, Download, RefreshCw } from 'lucide-react'
import { translate } from 'googleapis/build/src/apis/translate'

interface ArchiveFile {
  id: string
  name: string
  originalName: string
  mimeType: string
  size: string | number
  createdAt: string
  updatedAt: string
}

interface FilesResponse {
  files: ArchiveFile[]
  total: number
}

function formatFileSize(bytes: number | string): string {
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

function formatDate(date: string): string {
  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return 'Unknown date'

  return parsedDate.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function ArchivesClient() {
  const { translate } = useLanguage()

  const [archives, setArchives] = useState<ArchiveFile[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const fetchArchives = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
        '/api/files?category=archives&limit=100&sort=updatedAt&order=desc',
        { cache: 'no-store' },
      )

      if (!response.ok) {
        throw new Error(translate('Unable to load archive files.'))
      }

      const data: FilesResponse = await response.json()

      setArchives(data.files || [])
      setTotal(data.total || 0)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : translate('Something went wrong while loading archives.'),
      )
    } finally {
      setLoading(false)
    }
  }, [translate])

  useEffect(() => {
    fetchArchives()
  }, [fetchArchives])

  const handleDownload = async (file: ArchiveFile) => {
    try {
      setDownloadingId(file.id)

      const response = await fetch(
        `/api/files/${file.id}/download`,
      )

      if (!response.ok) {
        throw new Error(translate('Unable to download this archive.'))
      }

      const data: { url: string; filename?: string } =
        await response.json()

      if (!data.url) {
        throw new Error(translate('Download link was not returned.'))
      }

      const link = document.createElement('a')
      link.href = data.url
      link.download = data.filename || file.originalName || file.name
      link.target = '_blank'
      link.rel = 'noopener noreferrer'

      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : translate('Download failed. Please try again.'),
      )
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Archive className="h-6 w-6 text-yellow-500" />

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {translate('Archives')}
            </h1>

<p className="text-sm text-muted">
{translate(
  total === 1 ? '1 archive stored' : '{total} archives stored'
).replace('{total}', String(total))}
</p>
          </div>
        </div>

        <button
          onClick={fetchArchives}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          />
         {translate('Refresh')}
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="card p-8 text-center">
          <RefreshCw className="h-7 w-7 animate-spin mx-auto text-primary-500" />
          <p className="mt-3 text-sm text-muted">
            {translate('Loading your archives...')}
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="card p-6 text-center">
          <p className="text-sm text-red-500">{error}</p>

          <button
            onClick={fetchArchives}
            className="mt-3 text-sm text-primary-600 dark:text-primary-400 hover:underline"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && archives.length === 0 && (
        <div className="card p-10 text-center">
          <Archive className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-600" />

          <h2 className="mt-4 font-semibold text-slate-800 dark:text-white">
            {translate('No archives yet')}
          </h2>

          <p className="mt-2 text-sm text-muted">
            {translate('Your uploaded ZIP, TAR, RAR, and other supported archive files will appear here.')}
          </p>
        </div>
      )}

      {/* Archive cards */}
      {!loading && !error && archives.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {archives.map((file) => (
            <div key={file.id} className="card-hover">
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-2xl flex items-center justify-center mb-3">
                <Archive className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>

              <p
                title={file.originalName || file.name}
                className="font-medium text-slate-800 dark:text-slate-200 text-sm truncate"
              >
                {file.originalName || file.name}
              </p>

              <p className="text-xs text-muted mt-1">
                {formatFileSize(file.size)}
              </p>

              <p className="text-xs text-slate-400">
             {translate('Uploaded {date}').replace(
  '{date}',
  formatDate(file.createdAt),
)}
              </p>

              <button
                onClick={() => handleDownload(file)}
                disabled={downloadingId === file.id}
                className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50"
              >
                {downloadingId === file.id ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    {translate('Downloading...')}
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    {translate('Download')}
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
