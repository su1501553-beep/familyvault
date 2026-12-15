'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLanguage } from '../../../../components/providers/LanguageProvider'
import {
  FileText,
  Download,
  Eye,
  RefreshCw,
} from 'lucide-react'

interface DocumentFile {
  id: string
  name: string
  originalName: string
  mimeType: string
  size: string
  updatedAt: string
}

interface FilesResponse {
  files: DocumentFile[]
  total: number
}

const typeColors: Record<string, string> = {
  PDF: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  DOC: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  DOCX: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  XLS: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
  XLSX: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
  TXT: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400',
}

function getFileType(file: DocumentFile) {
  const filename = file.originalName || file.name
  const extension = filename.split('.').pop()?.toUpperCase()

  return extension && extension !== filename.toUpperCase()
    ? extension
    : 'FILE'
}

function formatSize(bytes: string) {
  const size = Number(bytes)

  if (!Number.isFinite(size) || size < 0) return 'Unknown size'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  }

  return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`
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

export default function DocumentsClient() {
  const { translate, language } = useLanguage()
  const [files, setFiles] = useState<DocumentFile[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyFileId, setBusyFileId] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<'preview' | 'download' | null>(null)

  const fetchDocuments = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        '/api/files?category=documents&limit=100&sort=updatedAt&order=desc',
        { cache: 'no-store' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load documents.')
      }

      const result = data as FilesResponse

      setFiles(result.files ?? [])
      setTotal(result.total ?? 0)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while loading documents.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchDocuments()
  }, [fetchDocuments])

  const accessFile = async (
    file: DocumentFile,
    action: 'preview' | 'download'
  ) => {
    let previewWindow: Window | null = null

    if (action === 'preview') {
      previewWindow = window.open('about:blank', '_blank')

      if (!previewWindow) {
        setError('Please allow pop-ups to preview documents.')
        return
      }
    }

    setBusyFileId(file.id)
    setBusyAction(action)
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
        throw new Error(data.error || 'Unable to access this document.')
      }

      if (action === 'preview') {
        if (previewWindow) {
          previewWindow.location.href = data.url
        }
      } else {
        const link = window.document.createElement('a')
        link.href = data.url
        link.download = data.filename || file.originalName || file.name
        window.document.body.appendChild(link)
        link.click()
        link.remove()
      }
    } catch (err) {
      previewWindow?.close()

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to access this document.'
      )
    } finally {
      setBusyFileId(null)
      setBusyAction(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <div className="flex flex-wrap items-center gap-3">
        <FileText className="h-6 w-6 text-blue-500" />

        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {translate('Documents')}
        </h1>

        <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">
          {total} {translate(total === 1 ? 'file' : 'files')}
        </span>

        <button
          type="button"
          onClick={fetchDocuments}
          disabled={loading}
          className="ml-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          />
          {translate('Refresh')}
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400"
        >
          {translate(error)}
        </div>
      )}

      {/* Documents table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-700/50">
              <tr>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  {translate('Name')}
                </th>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  {translate('Type')}
                </th>
                <th className="hidden p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted md:table-cell">
                  {translate('Size')}
                </th>
                <th className="hidden p-4 text-left text-xs font-semibold uppercase tracking-wider text-muted lg:table-cell">
                  {translate('Modified')}
                </th>
                <th className="p-4 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                  {translate('Actions')}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-muted">
                    <RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin" />
                    {translate('Loading documents...')}
                  </td>
                </tr>
              ) : files.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center">
                    <FileText className="mx-auto mb-3 h-9 w-9 text-slate-400" />
                    <p className="font-medium text-slate-700 dark:text-slate-200">
                      {translate('No documents found')}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {translate('Your uploaded documents will appear here.')}
                    </p>
                  </td>
                </tr>
              ) : (
                files.map((file) => {
                  const name = file.originalName || file.name
                  const type = getFileType(file)
                  const isBusy = busyFileId === file.id

                  return (
                    <tr
                      key={file.id}
                      className="group transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30"
                    >
                      <td className="p-4">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="h-5 w-5 flex-shrink-0 text-slate-400" />
                          <span
                            title={name}
                            className="max-w-[180px] truncate font-medium text-slate-800 dark:text-slate-200"
                          >
                            {name}
                          </span>
                        </div>
                      </td>

                      <td className="p-4">
                        <span
                          className={`badge text-xs ${
                            typeColors[type] ??
                            'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {type}
                        </span>
                      </td>

                      <td className="hidden p-4 text-muted md:table-cell">
                        {translate(formatSize(file.size))}
                      </td>

                      <td className="hidden p-4 text-muted lg:table-cell">
                        {translate(formatDate(file.updatedAt, language))}
                      </td>

                      <td className="p-4">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            title={translate('Preview document')}
                            aria-label={`${translate('Preview')} ${name}`}
                            disabled={isBusy}
                            onClick={() => accessFile(file, 'preview')}
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-blue-500 disabled:opacity-40 dark:hover:bg-slate-600"
                          >
                            {isBusy && busyAction === 'preview' ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            title={translate('Download document')}
                            aria-label={`${translate('Download')} ${name}`}
                            disabled={isBusy}
                            onClick={() => accessFile(file, 'download')}
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-primary-600 disabled:opacity-40 dark:hover:bg-slate-600"
                          >
                            {isBusy && busyAction === 'download' ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
