'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  Video,
  Play,
  Pause,
  Download,
  RefreshCw,
  AlertCircle,
  Film,
} from 'lucide-react'

type VideoFile = {
  id: string
  name: string
  originalName: string
  mimeType: string
  size: string
  duration: number | null
  updatedAt: string
  previewUrl?: string
}

function formatSize(bytes: string | number) {
  const size = Number(bytes)

  if (!Number.isFinite(size) || size <= 0) return '0 Bytes'

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(size) / Math.log(1024)),
    units.length - 1
  )

  return `${(size / Math.pow(1024, index)).toFixed(1)} ${units[index]}`
}

function formatDuration(seconds: number | null) {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return '--:--'
  }

  const totalSeconds = Math.floor(seconds)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const remainingSeconds = totalSeconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds
    ).padStart(2, '0')}`
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

function formatDate(date: string, language: 'en' | 'am') {
  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) return 'Unknown date'

  return parsed.toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function VideosClient() {
  const { translate, language } = useLanguage()
  const [videos, setVideos] = useState<VideoFile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const fetchVideos = useCallback(async () => {
    setLoading(true)
    setError('')
    setPlayingId(null)

    try {
      const response = await fetch(
        '/api/files?category=videos&limit=100&sort=updatedAt&order=desc',
        { cache: 'no-store' }
      )

      if (!response.ok) {
        throw new Error('Failed to load videos.')
      }

      const data = await response.json()
      const files: VideoFile[] = data.files ?? []

      const videosWithUrls = await Promise.all(
        files.map(async (file) => {
          try {
            const previewResponse = await fetch(
              `/api/files/${file.id}/download?preview=1`,
              { cache: 'no-store' }
            )

            if (!previewResponse.ok) return file

            const previewData = await previewResponse.json()

            return {
              ...file,
              previewUrl: previewData.url,
            }
          } catch {
            return file
          }
        })
      )

      setVideos(videosWithUrls)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchVideos()
  }, [fetchVideos])

  async function handleDownload(video: VideoFile) {
    setDownloadingId(video.id)

    try {
      const response = await fetch(`/api/files/${video.id}/download`)

      if (!response.ok) {
        throw new Error('Unable to download this video.')
      }

      const data = await response.json()

      const link = document.createElement('a')
      link.href = data.url
      link.download = data.filename || video.originalName || video.name
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      alert(translate(err instanceof Error ? err.message : 'Download failed.'))
    } finally {
      setDownloadingId(null)
    }
  }

  function toggleVideo(videoId: string) {
    setPlayingId((current) =>
      current === videoId ? null : videoId
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Video className="h-6 w-6 text-purple-500" />

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('Videos')}
          </h1>

          <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">
            {loading ? translate('Loading...') : translate('{count} files').replace('{count}', String(videos.length))}
          </span>
        </div>

        <button
          onClick={fetchVideos}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          />
          {translate('Refresh')}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {translate(error)}
          <button
            onClick={fetchVideos}
            className="ml-auto font-medium underline"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="card animate-pulse space-y-3 p-3"
            >
              <div className="aspect-video rounded-xl bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && videos.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <Film className="mb-3 h-12 w-12 text-slate-400" />

          <h2 className="font-semibold text-slate-800 dark:text-white">
            {translate('No videos found')}
          </h2>

          <p className="mt-1 text-sm text-muted">
            {translate('Videos you upload will appear here.')}
          </p>
        </div>
      )}

      {/* Video gallery */}
      {!loading && videos.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => {
            const isPlaying = playingId === video.id

            return (
              <div
                key={video.id}
                className="card-hover group overflow-hidden"
              >
                {/* Video preview */}
                <div className="relative mb-3 flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-slate-900 dark:bg-slate-950">
                  {video.previewUrl ? (
                    <video
                      key={video.id}
                      src={video.previewUrl}
                      controls={isPlaying}
                      preload="metadata"
                      playsInline
                      className="h-full w-full object-contain"
                      onPlay={() => setPlayingId(video.id)}
                      onPause={() =>
                        setPlayingId((current) =>
                          current === video.id ? null : current
                        )
                      }
                      onEnded={() => setPlayingId(null)}
                      onError={() => {
                        setVideos((current) =>
                          current.map((item) =>
                            item.id === video.id
                              ? { ...item, previewUrl: undefined }
                              : item
                          )
                        )
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Video className="h-10 w-10 text-slate-600" />
                      <span className="text-xs text-slate-500">
                        {translate('Preview unavailable')}
                      </span>
                    </div>
                  )}

                  {video.previewUrl && !isPlaying && (
                    <button
                      type="button"
                      onClick={() => toggleVideo(video.id)}
                      className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors hover:bg-black/40"
                      aria-label={`${translate('Play')} ${video.originalName || video.name}`}
                    >
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-transform group-hover:scale-110">
                        <Play className="h-7 w-7 fill-white text-white" />
                      </span>
                    </button>
                  )}

                  {video.previewUrl && isPlaying && (
                    <button
                      type="button"
                      onClick={() => setPlayingId(null)}
                      className="absolute right-2 top-2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                      aria-label={translate('Close video controls')}
                    >
                      <Pause className="h-4 w-4" />
                    </button>
                  )}

                  <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
                    {formatDuration(video.duration)}
                  </span>
                </div>

                {/* Video information */}
                <p
                  className="truncate text-sm font-medium text-slate-800 dark:text-slate-200"
                  title={video.originalName || video.name}
                >
                  {video.originalName || video.name}
                </p>

                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="truncate text-xs text-muted">
                    {translate(formatSize(video.size))} · {translate(formatDate(video.updatedAt, language))}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleDownload(video)}
                    disabled={downloadingId === video.id}
                    className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-primary-600 disabled:opacity-50 dark:hover:bg-slate-700"
                    title={translate('Download video')}
                    aria-label={`${translate('Download')} ${video.originalName || video.name}`}
                  >
                    {downloadingId === video.id ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
