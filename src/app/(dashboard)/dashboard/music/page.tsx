'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  Music,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Download,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'

type Track = {
  id: string
  name: string
  originalName: string
  mimeType: string
  size: string
  duration: number | null
  updatedAt: string
  previewUrl?: string
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'

  const minutes = Math.floor(seconds / 60)
  const remaining = Math.floor(seconds % 60)

  return `${minutes}:${String(remaining).padStart(2, '0')}`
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

export default function MusicPage() {
  const { translate } = useLanguage()
  const audioRef = useRef<HTMLAudioElement>(null)

  const [tracks, setTracks] = useState<Track[]>([])
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.75)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const currentTrack = tracks[current]

  const fetchTracks = useCallback(async () => {
    setLoading(true)
    setError('')
    setPlaying(false)

    try {
      const response = await fetch(
        '/api/files?category=audio&limit=100&sort=updatedAt&order=desc',
        { cache: 'no-store' }
      )

      if (!response.ok) {
        throw new Error('Failed to load audio files.')
      }

      const data = await response.json()
      const files: Track[] = data.files ?? []

      const tracksWithUrls = await Promise.all(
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

      setTracks(tracksWithUrls)
      setCurrent(0)
      setCurrentTime(0)
      setDuration(0)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTracks()
  }, [fetchTracks])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    audio.volume = volume
  }, [volume])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentTrack?.previewUrl) return

    audio.load()
    setCurrentTime(0)
    setDuration(0)

    if (playing) {
      audio.play().catch(() => setPlaying(false))
    }
  }, [currentTrack?.previewUrl, current, playing])

  async function togglePlay() {
    const audio = audioRef.current
    if (!audio || !currentTrack?.previewUrl) return

    if (audio.paused) {
      try {
        await audio.play()
        setPlaying(true)
      } catch {
        setError('Unable to play this audio file. Check its format or preview URL.')
      }
    } else {
      audio.pause()
      setPlaying(false)
    }
  }

  function selectTrack(index: number) {
    if (index < 0 || index >= tracks.length) return

    setCurrent(index)
    setCurrentTime(0)
    setPlaying(true)
  }

  function playPrevious() {
    if (currentTime > 3 && audioRef.current) {
      audioRef.current.currentTime = 0
      return
    }

    selectTrack(Math.max(0, current - 1))
  }

  function playNext() {
    if (current < tracks.length - 1) {
      selectTrack(current + 1)
    } else {
      setPlaying(false)
      setCurrentTime(0)
    }
  }

  async function handleDownload(track: Track) {
    setDownloadingId(track.id)

    try {
      const response = await fetch(`/api/files/${track.id}/download`)

      if (!response.ok) {
        throw new Error('Unable to download this audio file.')
      }

      const data = await response.json()

      const link = document.createElement('a')
      link.href = data.url
      link.download = data.filename || track.originalName || track.name
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      alert(translate(err instanceof Error ? err.message : 'Download failed.'))
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        src={currentTrack?.previewUrl}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        onLoadedMetadata={(event) =>
          setDuration(event.currentTarget.duration)
        }
        onEnded={playNext}
        onError={() => {
          setPlaying(false)
          setError('This audio file could not be played in your browser.')
        }}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Music className="h-6 w-6 text-orange-500" />

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('Music & Audio')}
          </h1>

          <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">
            {loading ? translate('Loading...') : translate('{count} files').replace('{count}', String(tracks.length))}
          </span>
        </div>

        <button
          onClick={fetchTracks}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {translate('Refresh')}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{translate(error)}</span>
          <button
            onClick={() => setError('')}
            className="ml-auto underline"
          >
            {translate('Dismiss')}
          </button>
        </div>
      )}

      {/* Main player */}
      {!loading && tracks.length > 0 && (
        <div className="card bg-gradient-to-r from-slate-900 to-slate-800 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-orange-500/20">
              <Music className="h-7 w-7 text-orange-400" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {currentTrack?.originalName || currentTrack?.name || translate('Select a track')}
              </p>
              <p className="text-sm text-slate-400">
                {translate('FamilyVault Audio Library')}
              </p>
            </div>

            {currentTrack && (
              <button
                onClick={() => handleDownload(currentTrack)}
                disabled={downloadingId === currentTrack.id}
                title={translate('Download current track')}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                {downloadingId === currentTrack.id ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <Download className="h-5 w-5" />
                )}
              </button>
            )}
          </div>

          {/* Progress */}
          <div className="mt-5 space-y-2">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(currentTime, duration || 0)}
              disabled={!duration}
              onChange={(event) => {
                const value = Number(event.target.value)
                if (audioRef.current) {
                  audioRef.current.currentTime = value
                }
                setCurrentTime(value)
              }}
              className="w-full cursor-pointer accent-orange-400"
              aria-label={translate('Audio progress')}
            />

            <div className="flex justify-between text-xs text-slate-400">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-3 flex items-center justify-between">
            <div className="w-16" />

            <div className="flex items-center gap-5">
              <button
                onClick={playPrevious}
                disabled={current === 0 && currentTime === 0}
                className="text-slate-400 transition-colors hover:text-white disabled:opacity-30"
                title={translate('Previous track')}
              >
                <SkipBack className="h-5 w-5" />
              </button>

              <button
                onClick={togglePlay}
                disabled={!currentTrack?.previewUrl}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-500 transition-colors hover:bg-orange-400 disabled:opacity-40"
                title={translate(playing ? 'Pause' : 'Play')}
              >
                {playing ? (
                  <Pause className="h-5 w-5 fill-white" />
                ) : (
                  <Play className="h-5 w-5 fill-white" />
                )}
              </button>

              <button
                onClick={playNext}
                disabled={current >= tracks.length - 1}
                className="text-slate-400 transition-colors hover:text-white disabled:opacity-30"
                title={translate('Next track')}
              >
                <SkipForward className="h-5 w-5" />
              </button>
            </div>

            <div className="flex w-20 items-center gap-2">
              <Volume2 className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(event) => setVolume(Number(event.target.value))}
                className="w-full cursor-pointer accent-orange-400"
                aria-label={translate('Volume')}
              />
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card animate-pulse space-y-4">
          <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-700" />
          <div className="h-10 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && tracks.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <Music className="mb-3 h-12 w-12 text-slate-400" />
          <h2 className="font-semibold text-slate-800 dark:text-white">
            {translate('No audio files found')}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {translate('Your uploaded music and audio files will appear here.')}
          </p>
        </div>
      )}

      {/* Track list */}
      {!loading && tracks.length > 0 && (
        <div className="card space-y-1 p-3">
          <h2 className="px-3 pb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            {translate('Your Audio Library')}
          </h2>

          {tracks.map((track, index) => (
            <div
              key={track.id}
              className={`flex items-center gap-3 rounded-xl p-3 transition-colors ${
                index === current
                  ? 'bg-orange-50 dark:bg-orange-900/20'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
              }`}
            >
              <button
                onClick={() => selectTrack(index)}
                disabled={!track.previewUrl}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg disabled:opacity-40 ${
                  index === current
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-700'
                }`}
                title={translate(index === current && playing ? 'Play again' : 'Play track')}
              >
                {index === current && playing ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm font-medium ${
                    index === current
                      ? 'text-orange-600 dark:text-orange-400'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                  title={track.originalName || track.name}
                >
                  {track.originalName || track.name}
                </p>

                <p className="text-xs text-muted">
                  {formatSize(track.size)} ·{' '}
                  {new Date(track.updatedAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-muted">
                  {track.duration ? formatTime(track.duration) : '--:--'}
                </span>

                <button
                  onClick={() => handleDownload(track)}
                  disabled={downloadingId === track.id}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-primary-600 disabled:opacity-50 dark:hover:bg-slate-700"
                  title={translate('Download audio')}
                  aria-label={`${translate('Download')} ${track.originalName || track.name}`}
                >
                  {downloadingId === track.id ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
