'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { FolderOpen, FolderPlus, MoreVertical, ChevronRight, Loader2 } from 'lucide-react'

type FolderItem = { id: string; name: string; createdAt: string }
const folderColors = ['bg-blue-400', 'bg-red-400', 'bg-purple-400', 'bg-orange-400', 'bg-green-400', 'bg-cyan-400']

export default function FoldersPage() {
  const [showNew, setShowNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadFolders = useCallback(async () => {
    setError('')
    try {
      const response = await fetch('/api/folders')
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to load folders.')
      setFolders(result.folders)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load folders.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadFolders() }, [loadFolders])

  const createFolder = async () => {
    const name = newName.trim()
    if (!name || saving) return
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to create folder.')
      setFolders(current => [...current, result.folder])
      setNewName('')
      setShowNew(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create folder.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Folders</h1>
        <button onClick={() => setShowNew(true)} className="btn-primary text-sm py-2 px-4">
          <FolderPlus className="h-4 w-4" />New Folder
        </button>
      </div>

      {showNew && (
        <div className="card border-primary-200 dark:border-primary-800 flex items-center gap-3">
          <FolderOpen className="h-5 w-5 text-primary-500 flex-shrink-0" />
          <input autoFocus type="text" maxLength={255} placeholder="Folder name" value={newName} onChange={e => setNewName(e.target.value)}
            className="input-field py-2 flex-1" onKeyDown={e => { if (e.key === 'Enter') void createFolder(); if (e.key === 'Escape') { setShowNew(false); setNewName('') } }} />
          <button onClick={() => void createFolder()} disabled={!newName.trim() || saving} className="btn-primary text-sm py-2 px-3">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}Create
          </button>
          <button onClick={() => { setShowNew(false); setNewName('') }} className="text-sm text-muted hover:text-slate-700 dark:hover:text-slate-300">Cancel</button>
        </div>
      )}

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {loading ? <div className="card text-sm text-muted">Loading folders…</div> : folders.length === 0 ? (
        <div className="card text-center text-muted">No folders yet. Create one to organize your files.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {folders.map((folder, index) => (
          <Link key={folder.id} href={`/dashboard/files?folderId=${encodeURIComponent(folder.id)}`} className="card-hover group">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-12 h-12 ${folderColors[index % folderColors.length]} rounded-2xl flex items-center justify-center`}>
                <FolderOpen className="h-6 w-6 text-white" />
              </div>
              <button className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-opacity">
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{folder.name}</p>
            <p className="text-xs text-muted mt-0.5">Created {new Date(folder.createdAt).toLocaleDateString()}</p>
            <div className="flex items-center gap-1 mt-2 text-xs text-primary-600 dark:text-primary-400 opacity-0 group-hover:opacity-100 transition-opacity">
              <span>Open</span><ChevronRight className="h-3 w-3" />
            </div>
          </Link>
        ))}
        </div>
      )}
    </div>
  )
}
