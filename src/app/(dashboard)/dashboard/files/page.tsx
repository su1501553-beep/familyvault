'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Upload, Grid, List, Search, FolderPlus, Download, Trash2, FileText,
  Image as ImageIcon, Video, Music, Archive, Loader2, RefreshCw,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'

type FileItem = {
  id: string
  name: string
  originalName: string
  size: string
  mimeType: string
  updatedAt: string
}

function formatBytes(size: string) {
  const value = Number(size)
  if (!value) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return <ImageIcon className="h-5 w-5 text-pink-500" />
  if (mimeType.startsWith('video/')) return <Video className="h-5 w-5 text-purple-500" />
  if (mimeType.startsWith('audio/')) return <Music className="h-5 w-5 text-orange-500" />
  if (mimeType.includes('zip') || mimeType.includes('compressed')) return <Archive className="h-5 w-5 text-amber-500" />
  return <FileText className="h-5 w-5 text-blue-500" />
}

export default function FilesPage() {
  const [view, setView] = useState<'grid' | 'list'>('list')
  const [search, setSearch] = useState('')
  const [folderId, setFolderId] = useState<string | null>(null)
  const [files, setFiles] = useState<FileItem[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const loadFiles = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ limit: '100', folderId: folderId ?? 'root' })
      if (search.trim()) params.set('search', search.trim())
      const response = await fetch(`/api/files?${params}`)
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to load files.')
      setFiles(result.files)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load files.')
    } finally {
      setLoading(false)
    }
  }, [folderId, search])

  useEffect(() => {
    setFolderId(new URLSearchParams(window.location.search).get('folderId'))
  }, [])

  useEffect(() => { void loadFiles() }, [loadFiles])

  const uploadFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!selectedFiles.length) return

    setUploading(true)
    setError('')
    try {
      for (const file of selectedFiles) {
        const contentType = file.type || 'application/octet-stream'
        const createResponse = await fetch('/api/files/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: file.name,
            contentType,
            size: file.size,
            ...(folderId ? { folderId } : {}),
          }),
        })
        const upload = await createResponse.json()
        if (!createResponse.ok) throw new Error(upload.error ?? `Unable to prepare ${file.name} for upload.`)

        const putResponse = await fetch(upload.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': contentType },
          body: file,
        })
        if (!putResponse.ok) {
          await fetch(`/api/files/${upload.fileId}`, { method: 'DELETE' })
          throw new Error(`Upload failed for ${file.name}. Check your storage bucket CORS and credentials.`)
        }

        const completeResponse = await fetch('/api/files/upload-complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileId: upload.fileId }),
        })
        const completion = await completeResponse.json()
        if (!completeResponse.ok) throw new Error(completion.error ?? `Unable to complete the upload for ${file.name}.`)
      }
      await loadFiles()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
      await loadFiles()
    } finally {
      setUploading(false)
    }
  }

  const downloadFile = async (id: string) => {
    setError('')
    try {
      const response = await fetch(`/api/files/${id}/download`)
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to download this file.')
      window.location.assign(result.url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download this file.')
    }
  }

  const deleteSelected = async () => {
    setWorking(true)
    setError('')
    try {
      const results = await Promise.all(selected.map(id => fetch(`/api/files/${id}`, { method: 'DELETE' })))
      const failed = results.find(response => !response.ok)
      if (failed) {
        const result = await failed.json()
        throw new Error(result.error ?? 'Some selected files could not be moved to trash.')
      }
      setSelected([])
      await loadFiles()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete selected files.')
    } finally {
      setWorking(false)
    }
  }

  const toggleSelect = (id: string) =>
    setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Files</h1>
        <div className="flex gap-2">
          <Link href="/dashboard/folders" className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
            <FolderPlus className="h-4 w-4" />New Folder
          </Link>
          <input ref={inputRef} type="file" multiple className="hidden" onChange={uploadFiles} />
          <button onClick={() => inputRef.current?.click()} disabled={uploading} className="btn-primary text-sm py-2 px-4">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="Search files..." value={search} onChange={event => setSearch(event.target.value)} className="input-field pl-10 py-2" />
        </div>
        <div className="flex border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden">
          <button aria-label="List view" onClick={() => setView('list')} className={cn('p-2', view === 'list' ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700')}>
            <List className="h-4 w-4" />
          </button>
          <button aria-label="Grid view" onClick={() => setView('grid')} className={cn('p-2', view === 'grid' ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700')}>
            <Grid className="h-4 w-4" />
          </button>
        </div>
        <button aria-label="Refresh files" onClick={() => void loadFiles()} disabled={loading} className="p-2 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700">
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {selected.length > 0 && (
        <div className="flex items-center gap-3 p-3 bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-200 dark:border-primary-800">
          <span className="text-sm font-medium text-primary-700 dark:text-primary-300">{selected.length} selected</span>
          <button onClick={() => void deleteSelected()} disabled={working} className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 disabled:opacity-50">
            {working ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}Move to trash
          </button>
          <button onClick={() => setSelected([])} className="ml-auto text-xs text-slate-400 hover:text-slate-600">Clear</button>
        </div>
      )}

      {loading ? <div className="card text-sm text-muted">Loading files…</div> : files.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-muted">{search ? 'No files match your search.' : 'No files here yet. Upload a file to get started.'}</p>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {files.map(file => (
            <button key={file.id} onClick={() => toggleSelect(file.id)} className={cn('card-hover p-4 text-center relative', selected.includes(file.id) && 'ring-2 ring-primary-500')}>
              <div className="flex justify-center mb-2">{getFileIcon(file.mimeType)}</div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{file.name}</p>
              <p className="text-xs text-muted mt-0.5">{formatBytes(file.size)}</p>
              <span className="sr-only">{selected.includes(file.id) ? 'Selected' : 'Select file'}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
              <tr>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">
                  <input aria-label="Select all files" type="checkbox" checked={files.length > 0 && selected.length === files.length} onChange={event => setSelected(event.target.checked ? files.map(file => file.id) : [])} className="rounded" />
                </th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Name</th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden sm:table-cell">Type</th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden md:table-cell">Size</th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden lg:table-cell">Modified</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {files.map(file => (
                <tr key={file.id} className={cn('group hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors', selected.includes(file.id) && 'bg-primary-50 dark:bg-primary-900/10')}>
                  <td className="p-4"><input aria-label={`Select ${file.name}`} type="checkbox" checked={selected.includes(file.id)} onChange={() => toggleSelect(file.id)} className="rounded" /></td>
                  <td className="p-4">
                    <div className="flex items-center gap-2.5">
                      {getFileIcon(file.mimeType)}
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[180px]">{file.name}</span>
                    </div>
                  </td>
                  <td className="p-4 hidden sm:table-cell"><span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">{file.mimeType}</span></td>
                  <td className="p-4 text-muted hidden md:table-cell">{formatBytes(file.size)}</td>
                  <td className="p-4 text-muted hidden lg:table-cell">{new Date(file.updatedAt).toLocaleDateString()}</td>
                  <td className="p-4">
                    <button aria-label={`Download ${file.name}`} onClick={() => void downloadFile(file.id)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-400 hover:text-primary-600">
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
