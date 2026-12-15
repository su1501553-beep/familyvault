
'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  Star,
  Download,
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  RefreshCw,
  Trash2,
} from 'lucide-react'

type FavoriteFile = {
  id: string
  name: string
  size: string | number
  mimeType?: string | null
  createdAt: string
  updatedAt: string
}

type Favorite = {
  id: string
  createdAt: string
  file: FavoriteFile
}

function formatSize(value: string | number) {
  const bytes = Number(value)

  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes === 0) return '0 Bytes'

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )

  return `${(bytes / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

function getFileType(file: FavoriteFile) {
  const mime = file.mimeType?.toLowerCase() ?? ''
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

  if (mime.startsWith('image/')) return 'Image'
  if (mime.startsWith('video/')) return 'Video'
  if (mime.startsWith('audio/')) return 'Audio'
  if (mime.includes('pdf') || extension === 'pdf') return 'PDF'

  if (
    mime.includes('zip') ||
    mime.includes('compressed') ||
    ['zip', 'rar', '7z', 'tar', 'gz'].includes(extension)
  ) return 'Archive'

  if (
    mime.includes('spreadsheet') ||
    ['xls', 'xlsx', 'csv'].includes(extension)
  ) return 'Spreadsheet'

  if (
    mime.includes('word') ||
    mime.includes('document') ||
    ['doc', 'docx', 'txt', 'rtf'].includes(extension)
  ) return 'Document'

  return 'File'
}

function FileIcon({ file }: { file: FavoriteFile }) {
  const type = getFileType(file)
  const className = 'h-8 w-8'

  switch (type) {
    case 'Image':
      return <FileImage className={`${className} text-purple-500`} />
    case 'Video':
      return <FileVideo className={`${className} text-pink-500`} />
    case 'Audio':
      return <FileAudio className={`${className} text-orange-500`} />
    case 'Archive':
      return <FileArchive className={`${className} text-amber-500`} />
    case 'PDF':
    case 'Document':
    case 'Spreadsheet':
      return <FileText className={`${className} text-blue-500`} />
    default:
      return <File className={`${className} text-slate-500`} />
  }
}

export default function FavoritesPage() {
  const { translate } = useLanguage()
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState<string | null>(null)

  const loadFavorites = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    try {
      const response = await fetch('/api/favorites', {
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error('Unable to load your favorites.')
      }

      const data = await response.json()
      setFavorites(Array.isArray(data.favorites) ? data.favorites : [])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while loading favorites.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadFavorites()
  }, [loadFavorites])

  const removeFavorite = async (fileId: string) => {
    setRemovingId(fileId)
    setError('')

    try {
      const response = await fetch(
        `/api/favorites?fileId=${encodeURIComponent(fileId)}`,
        { method: 'DELETE' }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Could not remove favorite.')
      }

      setFavorites((current) =>
        current.filter((favorite) => favorite.file.id !== fileId)
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not remove favorite.'
      )
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {translate('Favorites')}
            </h1>
            <p className="text-sm text-muted">
              {translate('Your saved favorite files')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadFavorites(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
          />
          {translate('Refresh')}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {translate(error)}
          <button
            type="button"
            onClick={() => loadFavorites()}
            className="ml-2 font-semibold underline"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="card py-16 text-center text-muted">
          {translate('Loading your favorites...')}
        </div>
      ) : favorites.length === 0 ? (
        <div className="card py-16 text-center">
          <Star className="mx-auto mb-3 h-12 w-12 text-slate-200 dark:text-slate-600" />
          <p className="font-medium text-slate-700 dark:text-slate-300">
            {translate('No favorites yet')}
          </p>
          <p className="mt-1 text-sm text-muted">
            {translate('Add files to your favorites to find them quickly here.')}
          </p>
          <Link
            href="/dashboard/files"
            className="mt-4 inline-block font-medium text-primary-600 hover:underline dark:text-primary-400"
          >
            {translate('Browse My Files')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map(({ file }) => (
            <div key={file.id} className="card-hover group">
              <div className="mb-4 flex items-start justify-between">
                <FileIcon file={file} />
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              </div>

              <p
                className="truncate text-sm font-medium text-slate-800 dark:text-slate-200"
                title={file.name}
              >
                {file.name}
              </p>

              <p className="mt-1 text-xs text-muted">
                {formatSize(file.size)} · {getFileType(file)}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-700">
                <a
                  href={`/api/files/${file.id}/download`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  {translate('Download')}
                </a>

                <button
                  type="button"
                  onClick={() => removeFavorite(file.id)}
                  disabled={removingId === file.id}
                  title={translate('Remove from favorites')}
                  aria-label={`${translate('Remove')} ${file.name} ${translate('from favorites')}`}
                  className="inline-flex items-center gap-1.5 rounded-lg p-2 text-xs text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                  {translate(removingId === file.id ? 'Removing...' : 'Remove')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && favorites.length > 0 && (
        <p className="text-xs text-muted">
          {translate('Showing {count} favorite files.').replace('{count}', String(favorites.length))}
        </p>
      )}
    </div>
  )
}
