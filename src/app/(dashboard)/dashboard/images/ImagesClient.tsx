
'use client'
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  Image as ImageIcon,
  Download,
  ZoomIn,
  RefreshCw,
} from 'lucide-react'

interface ImageFile {
  id: string
  name: string
  originalName: string
  mimeType: string
  size: string
  updatedAt: string
}

interface ImageItem extends ImageFile {
  previewUrl?: string
}

interface FilesResponse {
  files: ImageFile[]
  total: number
}

function formatSize(bytes: string) {
  const size = Number(bytes)

  if (!Number.isFinite(size) || size < 0) return 'Unknown size'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 ** 3) return `${(size / 1024 ** 2).toFixed(1)} MB`

  return `${(size / 1024 ** 3).toFixed(2)} GB`
}

function formatDate(value: string, language: 'en' | 'am') {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Unknown date'

  return date.toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function ImagesClient() {
  const { translate, language } = useLanguage()
  const [images, setImages] = useState<ImageItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyFileId, setBusyFileId] = useState<string | null>(null)
  const [failedPreviews, setFailedPreviews] = useState<string[]>([])

  const fetchImages = useCallback(async () => {
    setLoading(true)
    setError('')
    setFailedPreviews([])

    try {
      const response = await fetch(
        '/api/files?category=images&limit=100&sort=updatedAt&order=desc',
        { cache: 'no-store' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load images.')
      }

      const result = data as FilesResponse
      const records: ImageItem[] = result.files ?? []

      setTotal(result.total ?? 0)

      // Request temporary preview URLs for the image thumbnails.
      const imagesWithUrls = await Promise.all(
        records.map(async (file) => {
          try {
            const previewResponse = await fetch(
              `/api/files/${encodeURIComponent(file.id)}/download?preview=1`,
              { cache: 'no-store' }
            )

            if (!previewResponse.ok) {
              return file
            }

            const previewData = await previewResponse.json()

            return {
              ...file,
              previewUrl: previewData.url as string | undefined,
            }
          } catch {
            return file
          }
        })
      )

      setImages(imagesWithUrls)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while loading images.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchImages()
  }, [fetchImages])

  const accessImage = async (
    file: ImageItem,
    action: 'preview' | 'download'
  ) => {
    let previewWindow: Window | null = null

    if (action === 'preview') {
      previewWindow = window.open('about:blank', '_blank')

      if (!previewWindow) {
        setError('Please allow pop-ups to preview images.')
        return
      }
    }

    setBusyFileId(file.id)
    setError('')

    try {
      const response = await fetch(
        `/api/files/${encodeURIComponent(file.id)}/download${
          action === 'preview' ? '?preview=1' : ''
        }`,
        { cache: 'no-store' }
      )

      const data = await response.json()

      if (!response.ok || !data.url) {
        throw new Error(data.error || 'Unable to access this image.')
      }

      if (action === 'preview') {
        if (previewWindow) {
          previewWindow.location.href = data.url
        }
      } else {
        const link = document.createElement('a')
        link.href = data.url
        link.download = data.filename || file.originalName || file.name
        document.body.appendChild(link)
        link.click()
        link.remove()
      }
    } catch (err) {
      previewWindow?.close()

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to access this image.'
      )
    } finally {
      setBusyFileId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Heading */}
      <div className="flex flex-wrap items-center gap-3">
        <ImageIcon className="h-6 w-6 text-pink-500" />

        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {translate('Images')}
        </h1>

        <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">
          {total} {translate(total === 1 ? 'file' : 'files')}
        </span>

        <button
          type="button"
          onClick={fetchImages}
          disabled={loading}
          className="ml-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          />
          {translate('Refresh')}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400"
        >
          {translate(error)}
        </div>
      )}

      {/* Gallery */}
      {loading ? (
        <div className="card flex flex-col items-center justify-center py-12 text-muted">
          <RefreshCw className="mb-3 h-6 w-6 animate-spin" />
          {translate('Loading images...')}
        </div>
      ) : images.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-12 text-center">
          <ImageIcon className="mb-3 h-10 w-10 text-slate-400" />

          <p className="font-medium text-slate-700 dark:text-slate-200">
            {translate('No images found')}
          </p>

          <p className="mt-1 text-sm text-muted">
            {translate('Your uploaded images will appear here.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {images.map((file) => {
            const name = file.originalName || file.name
            const isBusy = busyFileId === file.id
            const previewFailed = failedPreviews.includes(file.id)

            return (
              <div
                key={file.id}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-700"
              >
                {file.previewUrl && !previewFailed ? (
                  <img
                    src={file.previewUrl}
                    alt={name}
                    loading="lazy"
                    onError={() =>
                      setFailedPreviews((current) =>
                        current.includes(file.id)
                          ? current
                          : [...current, file.id]
                      )
                    }
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2">
                    <ImageIcon className="h-10 w-10 text-slate-300 dark:text-slate-500" />
                    <span className="px-2 text-center text-xs text-muted">
                      {translate('Preview unavailable')}
                    </span>
                  </div>
                )}

                {/* Hover actions */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    title={translate('Preview')}
                    aria-label={`${translate('Preview')} ${name}`}
                    disabled={isBusy}
                    onClick={() => accessImage(file, 'preview')}
                    className="rounded-full bg-white/20 p-2 text-white hover:bg-white/30 disabled:opacity-50"
                  >
                    {isBusy ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <ZoomIn className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    title={translate('Download')}
                    aria-label={`${translate('Download')} ${name}`}
                    disabled={isBusy}
                    onClick={() => accessImage(file, 'download')}
                    className="rounded-full bg-white/20 p-2 text-white hover:bg-white/30 disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>

                {/* File information */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-8">
                  <p
                    title={name}
                    className="truncate text-xs font-medium text-white"
                  >
                    {name}
                  </p>

                  <div className="mt-0.5 flex items-center justify-between gap-1">
                    <span className="text-xs text-white/70">
                      {translate(formatSize(file.size))}
                    </span>

                    <span className="text-xs text-white/70">
                      {translate(formatDate(file.updatedAt, language))}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
