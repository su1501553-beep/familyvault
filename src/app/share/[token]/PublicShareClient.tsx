
'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Archive,
  Clock,
  Download,
  FileText,
  Folder,
  Home,
  Image as ImageIcon,
  Loader2,
  Music,
  RefreshCw,
  ShieldCheck,
  Video,
} from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'

type SharedFolder = {
  id: string
  name: string
  parentId: string | null
}

type SharedFile = {
  id: string
  name: string
  mimeType: string
  size: string
  folderId: string | null
  folderName?: string | null
}

type PublicShareData = {
  type: 'FILE' | 'FOLDER'
  permission: 'VIEW'
  expiresAt: string | null
  resource: {
    id: string
    name: string
    mimeType?: string
    size?: string
    createdAt?: string
  }
  folders: SharedFolder[]
  files: SharedFile[]
}

function formatSize(value: string | undefined, translate: (text: string) => string) {
  if (!value) return translate('Unknown size')

  const bytes = Number(value)

  if (!Number.isFinite(bytes) || bytes < 0) return translate('Unknown size')
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`

  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return ImageIcon
  if (mimeType.startsWith('video/')) return Video
  if (mimeType.startsWith('audio/')) return Music

  if (
    mimeType.includes('zip') ||
    mimeType.includes('compressed') ||
    mimeType.includes('archive')
  ) {
    return Archive
  }

  return FileText
}

function formatDate(value: string, language: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return language === 'am' ? 'ያልታወቀ ቀን' : 'Unknown date'

  return date.toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function PublicShareClient({
  token,
}: {
  token: string
}) {
  const { translate, language } = useLanguage()
  const [data, setData] = useState<PublicShareData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentFolderId, setCurrentFolderId] = useState('')

  const loadShare = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `/api/public/share/${encodeURIComponent(token)}`,
        {
          method: 'GET',
          cache: 'no-store',
          signal,
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.error || 'This shared link is unavailable.'
        )
      }

      setData(result as PublicShareData)

      if (result.type === 'FOLDER') {
        setCurrentFolderId(result.resource.id)
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load the shared content.'
      )
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [token])

  useEffect(() => {
    const controller = new AbortController()

    void loadShare(controller.signal)

    return () => controller.abort()
  }, [loadShare])

const folders = useMemo(() => data?.folders ?? [], [data?.folders])
const files = useMemo(() => data?.files ?? [], [data?.files])

  const currentFolder = useMemo(
    () => folders.find((folder) => folder.id === currentFolderId),
    [folders, currentFolderId]
  )

  const visibleFolders = useMemo(
    () => folders.filter((folder) => folder.parentId === currentFolderId),
    [folders, currentFolderId]
  )

  const visibleFiles = useMemo(
    () => files.filter((file) => file.folderId === currentFolderId),
    [files, currentFolderId]
  )

  const breadcrumbs = useMemo(() => {
    if (!data || data.type !== 'FOLDER') return []

    const result: SharedFolder[] = []
    let folder = folders.find((item) => item.id === currentFolderId)

    while (folder) {
      result.unshift(folder)

      if (folder.id === data.resource.id) break

      folder = folders.find((item) => item.id === folder?.parentId)
    }

    return result
  }, [data, folders, currentFolderId])

  const downloadUrl = (fileId: string) =>
    `/api/public/share/${encodeURIComponent(token)}/download/${encodeURIComponent(fileId)}`

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary-600 mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-300">
            {translate('Loading shared content...')}
          </p>
        </div>
      </main>
    )
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-950/40 flex items-center justify-center mx-auto mb-5">
            <AlertCircle className="w-7 h-7 text-red-500" />
          </div>

          <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {translate('Shared content unavailable')}
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            {translate(error || 'This shared link may have expired or been revoked.')}
          </p>

          <button
            type="button"
            onClick={() => void loadShare()}
            className="btn-primary w-full"
          >
            <RefreshCw className="w-4 h-4" />
            {translate('Try again')}
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 md:py-16 px-4">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-xl bg-primary-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              FamilyVault
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {translate('Secure file sharing')}
            </p>
          </div>
        </div>

        {/* Share information */}
        <section className="card mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-12 h-12 shrink-0 rounded-xl bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center">
                {data.type === 'FOLDER' ? (
                  <Folder className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                ) : (
                  <FileText className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white break-words">
                  {data.resource.name}
                </h2>

                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {data.type === 'FOLDER'
                    ? translate('{folders} folders · {files} files').replace('{folders}', String(folders.length)).replace('{files}', String(files.length))
                    : translate('A file has been shared with you')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30 px-3 py-2 rounded-lg shrink-0">
              <ShieldCheck className="w-4 h-4" />
              {translate('View access')}
            </div>
          </div>

          {data.expiresAt && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400">
              <Clock className="w-4 h-4 shrink-0" />
              {translate('Link expires on {date}').replace('{date}', formatDate(data.expiresAt, language))}
            </div>
          )}
        </section>

        {/* File browser */}
        <section className="card">
          {data.type === 'FOLDER' && (
            <div className="mb-6">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => setCurrentFolderId(data.resource.id)}
                  className="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:underline"
                >
                  <Home className="w-4 h-4" />
                  {translate('Shared folder')}
                </button>

                {breadcrumbs
                  .filter((folder) => folder.id !== data.resource.id)
                  .map((folder) => (
                    <span key={folder.id} className="flex items-center gap-2">
                      <span className="text-slate-400">/</span>
                      <button
                        type="button"
                        onClick={() => setCurrentFolderId(folder.id)}
                        className="text-primary-600 dark:text-primary-400 hover:underline"
                      >
                        {folder.name}
                      </button>
                    </span>
                  ))}
              </div>

              {currentFolderId !== data.resource.id && (
                <button
                  type="button"
                  onClick={() => {
                    const parent = folders.find(
                      (folder) => folder.id === currentFolder?.parentId
                    )

                    setCurrentFolderId(
                      parent?.id ?? data.resource.id
                    )
                  }}
                  className="mt-4 inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 hover:text-primary-600"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {translate('Back')}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {translate(data.type === 'FILE' ? 'Shared file' : 'Contents')}
            </h3>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              {data.type === 'FILE'
                ? translate('1 file')
                : translate('{count} items').replace('{count}', String(visibleFolders.length + visibleFiles.length))}
            </span>
          </div>

          {/* Single file share */}
          {data.type === 'FILE' && files.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3 min-w-0">
                {(() => {
                  const Icon = getFileIcon(files[0].mimeType)
                  return (
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                    </div>
                  )
                })()}

                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white break-words">
                    {files[0].name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {formatSize(files[0].size, translate)}
                  </p>
                </div>
              </div>

              <a
                href={downloadUrl(files[0].id)}
                className="btn-primary shrink-0"
              >
                <Download className="w-4 h-4" />
                {translate('Download')}
              </a>
            </div>
          )}

          {/* Folder contents */}
          {data.type === 'FOLDER' && (
            <div className="space-y-2">
              {visibleFolders.map((folder) => (
                <button
                  type="button"
                  key={folder.id}
                  onClick={() => setCurrentFolderId(folder.id)}
                  className="w-full flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center shrink-0">
                    <Folder className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  </div>

                  <span className="font-medium text-slate-900 dark:text-white break-words">
                    {folder.name}
                  </span>
                </button>
              ))}

              {visibleFiles.map((file) => {
                const Icon = getFileIcon(file.mimeType)

                return (
                  <div
                    key={file.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                      </div>

                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-white break-words">
                          {file.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {formatSize(file.size, translate)}
                        </p>
                      </div>
                    </div>

                    <a
                      href={downloadUrl(file.id)}
                      className="btn-outline shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      {translate('Download')}
                    </a>
                  </div>
                )
              })}

              {visibleFolders.length === 0 && visibleFiles.length === 0 && (
                <div className="text-center py-12">
                  <Folder className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                  <p className="text-slate-600 dark:text-slate-400">
                    {translate('This folder is empty.')}
                  </p>
                </div>
              )}
            </div>
          )}

          {data.type === 'FILE' && files.length === 0 && (
            <p className="text-center py-8 text-slate-500 dark:text-slate-400">
              {translate('The shared file is no longer available.')}
            </p>
          )}
        </section>

        {/* Footer */}
        <footer className="text-center mt-8 text-xs text-slate-500 dark:text-slate-400">
          <p>{translate('Shared securely with FamilyVault.')}</p>
          <p className="mt-1">
            {translate('Only download files you trust.')}
          </p>
        </footer>
      </div>
    </main>
  )
}
