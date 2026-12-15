
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Clock,
  Download,
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  RefreshCw,
} from 'lucide-react'

type RecentFile = {
  id: string
  name: string
  size: string | number
  mimeType?: string | null
  createdAt: string
  updatedAt: string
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

function formatDate(value: string, language: 'en' | 'am') {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat(language === 'am' ? 'am-ET' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function getFileType(file: RecentFile) {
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

function FileIcon({ file }: { file: RecentFile }) {
  const type = getFileType(file)
  const className = 'h-5 w-5'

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

export default function RecentPage() {
  const { translate, language } = useLanguage()
  const [files, setFiles] = useState<RecentFile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const loadFiles = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    try {
      const response = await fetch('/api/files?limit=100', {
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error('Unable to load your recent files.')
      }

      const data = await response.json()

      const recentFiles = Array.isArray(data.files) ? data.files : []

      const sortedFiles = [...recentFiles].sort(
        (a: RecentFile, b: RecentFile) =>
          new Date(b.updatedAt).getTime() -
          new Date(a.updatedAt).getTime()
      )

      setFiles(sortedFiles)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while loading files.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadFiles()
  }, [loadFiles])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Clock className="h-6 w-6 text-primary-600 dark:text-primary-400" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {translate('Recent Files')}
            </h1>
            <p className="text-sm text-muted">
              {translate('Your recently updated files')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadFiles(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {translate('Refresh')}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {translate(error)}
          <button
            type="button"
            onClick={() => loadFiles()}
            className="ml-2 font-semibold underline"
          >
            {translate('Try again')}
          </button>
        </div>
      )}

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-700/50">
              <tr>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  {translate('Name')}
                </th>
                <th className="hidden p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted sm:table-cell">
                  {translate('Type')}
                </th>
                <th className="hidden p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted md:table-cell">
                  {translate('Size')}
                </th>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  {translate('Last updated')}
                </th>
                <th className="p-4" />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-muted">
                    {translate('Loading your files...')}
                  </td>
                </tr>
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center">
                    <Clock className="mx-auto mb-3 h-9 w-9 text-slate-400" />
                    <p className="font-medium text-slate-700 dark:text-slate-200">
                      {translate('No recent files')}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {translate('Files you upload will appear here.')}
                    </p>
                    <Link
                      href="/dashboard/files"
                      className="mt-4 inline-block font-medium text-primary-600 hover:underline dark:text-primary-400"
                    >
                      {translate('Go to My Files')}
                    </Link>
                  </td>
                </tr>
              ) : (
                files.map((file) => (
                  <tr
                    key={file.id}
                    className="group transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30"
                  >
                    <td className="p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <FileIcon file={file} />
                        <span className="max-w-[200px] truncate font-medium text-slate-800 dark:text-slate-200">
                          {file.name}
                        </span>
                      </div>
                    </td>

                    <td className="hidden p-4 sm:table-cell">
                      <span className="badge bg-slate-100 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {getFileType(file)}
                      </span>
                    </td>

                    <td className="hidden p-4 text-muted md:table-cell">
                      {translate(formatSize(file.size))}
                    </td>

                    <td className="whitespace-nowrap p-4 text-muted">
                      {translate(formatDate(file.updatedAt || file.createdAt, language))}
                    </td>

                    <td className="p-4">
                      <a
                        href={`/api/files/${file.id}/download`}
                        title={translate('Download file')}
                        aria-label={`${translate('Download')} ${file.name}`}
                        className="inline-flex rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-primary-600 dark:hover:bg-slate-600 dark:hover:text-primary-400"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && files.length > 0 && (
        <p className="text-xs text-muted">
          {translate('Showing {count} recently updated files.').replace('{count}', String(files.length))}
        </p>
      )}
    </div>
  )
}
