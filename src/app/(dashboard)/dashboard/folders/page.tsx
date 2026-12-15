
'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  FolderOpen,
  FolderPlus,
  ChevronRight,
  Loader2,
  RefreshCw,
  X,
  Pencil,
  Check,
  Share2,
  Users,
  ShieldCheck,
  Lock,
  Trash2,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'
import { useLanguage } from '../../../../components/providers/LanguageProvider'

type FamilyItem = {
  id: string
  name: string
  role: string
}

type FolderItem = {
  id: string
  name: string
  color?: string | null
  parentId?: string | null
  userId?: string
  createdAt: string
}

type ShareItem = {
  id: string
  permission: 'VIEW' | 'CONTRIBUTE' | 'MANAGE'
  expiresAt: string | null
  type: string
  family: {
    id: string
    name: string
  } | null
  folder: {
    id: string
    name: string
  } | null
}

type FolderShareInfo = {
  id: string
  familyName: string
  permission: 'VIEW' | 'CONTRIBUTE' | 'MANAGE'
  expiresAt: string | null
}

const folderColors = [
  { name: 'Blue', value: 'blue', className: 'bg-blue-400' },
  { name: 'Red', value: 'red', className: 'bg-red-400' },
  { name: 'Purple', value: 'purple', className: 'bg-purple-400' },
  { name: 'Orange', value: 'orange', className: 'bg-orange-400' },
  { name: 'Green', value: 'green', className: 'bg-green-400' },
  { name: 'Cyan', value: 'cyan', className: 'bg-cyan-400' },
]

function getFolderColor(color?: string | null) {
  return folderColors.find((item) => item.value === color)?.className
    ?? 'bg-blue-400'
}

function isShareActive(share: ShareItem) {
  return !share.expiresAt || new Date(share.expiresAt).getTime() > Date.now()
}

export default function FoldersPage() {
  const { translate } = useLanguage()
  const [showNew, setShowNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('blue')
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [editingFolderId, setEditingFolderId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [renaming, setRenaming] = useState(false)

  // Family-sharing state
  const [shareTarget, setShareTarget] = useState<FolderItem | null>(null)
  const [families, setFamilies] = useState<FamilyItem[]>([])
  const [selectedFamilyId, setSelectedFamilyId] = useState('')
  const [sharePermission, setSharePermission] = useState<'VIEW' | 'CONTRIBUTE'>('VIEW')
  const [shareInfo, setShareInfo] = useState<FolderShareInfo | null>(null)
  const [loadingShareData, setLoadingShareData] = useState(false)
  const [savingShare, setSavingShare] = useState(false)
  const [revokingShare, setRevokingShare] = useState(false)
  const [shareError, setShareError] = useState('')
  const [shareSuccess, setShareSuccess] = useState('')

  const loadFolders = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/folders', {
        cache: 'no-store',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to load folders.')
      }

      setFolders(Array.isArray(result.folders) ? result.folders : [])
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load folders.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadFolders()
  }, [loadFolders])

  const createFolder = async () => {
    const name = newName.trim()

    if (!name || saving) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          color: newColor,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to create folder.')
      }

      setFolders((current) =>
        [...current, result.folder].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      )

      setNewName('')
      setNewColor('blue')
      setShowNew(false)
      setSuccess('Folder created successfully.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create folder.',
      )
    } finally {
      setSaving(false)
    }
  }

  const startRename = (folder: FolderItem) => {
    setEditingFolderId(folder.id)
    setEditingName(folder.name)
    setError('')
    setSuccess('')
  }

  const cancelRename = () => {
    setEditingFolderId(null)
    setEditingName('')
  }

  const renameFolder = async (folderId: string) => {
    const name = editingName.trim()

    if (!name || renaming) return

    setRenaming(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/folders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderId, name }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to rename folder.')
      }

      setFolders((current) =>
        current
          .map((folder) =>
            folder.id === folderId
              ? { ...folder, name: result.folder?.name ?? name }
              : folder,
          )
          .sort((a, b) => a.name.localeCompare(b.name)),
      )

      setEditingFolderId(null)
      setEditingName('')
      setSuccess('Folder renamed successfully.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to rename folder.',
      )
    } finally {
      setRenaming(false)
    }
  }

  const cancelCreate = () => {
    setShowNew(false)
    setNewName('')
    setNewColor('blue')
    setError('')
  }

  // Open the sharing dialog and load the owner's families and shares.
  const openShareDialog = async (folder: FolderItem) => {
    setShareTarget(folder)
    setSelectedFamilyId('')
    setSharePermission('VIEW')
    setShareInfo(null)
    setShareError('')
    setShareSuccess('')
    setLoadingShareData(true)

    try {
      const [familiesResponse, sharesResponse] = await Promise.all([
        fetch('/api/families', { cache: 'no-store' }),
        fetch('/api/share', { cache: 'no-store' }),
      ])

      const familiesResult = await familiesResponse.json()
      const sharesResult = await sharesResponse.json()

      if (!familiesResponse.ok) {
        throw new Error(familiesResult.error ?? 'Unable to load families.')
      }

      if (!sharesResponse.ok) {
        throw new Error(sharesResult.error ?? 'Unable to load sharing information.')
      }

      const ownerFamilies: FamilyItem[] = (
        Array.isArray(familiesResult.families)
          ? familiesResult.families
          : []
      ).filter((family: FamilyItem) => family.role === 'OWNER')

      setFamilies(ownerFamilies)

      const folderShares: ShareItem[] = (
        Array.isArray(sharesResult.shares)
          ? sharesResult.shares
          : []
      ).filter((share: ShareItem) =>
        share.folder?.id === folder.id &&
        share.type === 'FAMILY' &&
        share.family &&
        isShareActive(share),
      )

      const existingShare = folderShares[0]

      if (existingShare) {
        setShareInfo({
          id: existingShare.id,
          familyName: existingShare.family?.name ?? 'Family',
          permission: existingShare.permission,
          expiresAt: existingShare.expiresAt,
        })
        setSelectedFamilyId(existingShare.family?.id ?? '')
        setSharePermission(
          existingShare.permission === 'CONTRIBUTE'
            ? 'CONTRIBUTE'
            : 'VIEW',
        )
      } else if (ownerFamilies.length > 0) {
        setSelectedFamilyId(ownerFamilies[0].id)
      }
    } catch (err) {
      setShareError(
        err instanceof Error
          ? err.message
          : 'Unable to load sharing information.',
      )
    } finally {
      setLoadingShareData(false)
    }
  }

  const closeShareDialog = () => {
    if (savingShare || revokingShare) return

    setShareTarget(null)
    setFamilies([])
    setSelectedFamilyId('')
    setShareInfo(null)
    setShareError('')
    setShareSuccess('')
  }

  const createFolderShare = async () => {
    if (!shareTarget || !selectedFamilyId || savingShare) return

    setSavingShare(true)
    setShareError('')
    setShareSuccess('')

    try {
      const response = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'FAMILY',
          folderId: shareTarget.id,
          familyId: selectedFamilyId,
          permission: sharePermission,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to share this folder.')
      }

      const selectedFamily = families.find(
        (family) => family.id === selectedFamilyId,
      )

      setShareInfo({
        id: result.share.id,
        familyName: selectedFamily?.name ?? 'Family',
        permission: result.share.permission,
        expiresAt: result.share.expiresAt ?? null,
      })

      setShareSuccess('Folder shared successfully with your family.')
      await loadFolders()
    } catch (err) {
      setShareError(
        err instanceof Error ? err.message : 'Unable to share this folder.',
      )
    } finally {
      setSavingShare(false)
    }
  }

  const revokeFolderShare = async () => {
    if (!shareInfo || revokingShare) return

    const confirmed = window.confirm(
      translate('Stop sharing this folder with the family? Their access to this folder will be revoked. The folder and its files will not be deleted.'),
    )

    if (!confirmed) return

    setRevokingShare(true)
    setShareError('')
    setShareSuccess('')

    try {
      const response = await fetch(
        `/api/share?shareId=${encodeURIComponent(shareInfo.id)}`,
        { method: 'DELETE' },
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to revoke folder access.')
      }

      setShareInfo(null)
      setSelectedFamilyId('')
      setShareSuccess('Folder sharing has been revoked.')
      await loadFolders()
    } catch (err) {
      setShareError(
        err instanceof Error ? err.message : 'Unable to revoke folder access.',
      )
    } finally {
      setRevokingShare(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('My Folders')}
          </h1>
          <p className="text-sm text-muted mt-1">
            {translate('Organize your files into folders and share selected folders with your family.')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => void loadFolders()}
            disabled={loading}
            aria-label={translate('Refresh folders')}
            className="p-2 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            <RefreshCw
              className={cn('h-4 w-4', loading && 'animate-spin')}
            />
          </button>

          <button
            onClick={() => {
              setShowNew(true)
              setError('')
              setSuccess('')
            }}
            className="btn-primary text-sm py-2 px-4"
          >
            <FolderPlus className="h-4 w-4" />
            {translate('New Folder')}
          </button>
        </div>
      </div>

      {showNew && (
        <div className="card border-primary-200 dark:border-primary-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 dark:text-white">
              {translate('Create a new folder')}
            </h2>

            <button
              onClick={cancelCreate}
              aria-label={translate('Close folder form')}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <input
            autoFocus
            type="text"
            maxLength={255}
            placeholder={translate('Enter folder name')}
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void createFolder()
              if (event.key === 'Escape') cancelCreate()
            }}
            className="input-field py-2"
          />

          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              {translate('Choose folder color')}
            </p>

            <div className="flex flex-wrap gap-3">
              {folderColors.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  title={translate(color.name)}
                  aria-label={`${translate(color.name)} ${translate('folder color')}`}
                  aria-pressed={newColor === color.value}
                  onClick={() => setNewColor(color.value)}
                  className={cn(
                    'h-8 w-8 rounded-full transition-transform',
                    color.className,
                    newColor === color.value
                      ? 'ring-2 ring-offset-2 ring-primary-600 scale-110'
                      : 'hover:scale-110',
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void createFolder()}
              disabled={!newName.trim() || saving}
              className="btn-primary text-sm py-2 px-4 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {translate('Create Folder')}
            </button>

            <button
              onClick={cancelCreate}
              disabled={saving}
              className="text-sm px-4 py-2 rounded-xl text-muted hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              {translate('Cancel')}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {translate(error)}
        </p>
      )}

      {success && (
        <p role="status" className="text-sm text-green-600 dark:text-green-400">
          {translate(success)}
        </p>
      )}

      {loading ? (
        <div className="card flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          {translate('Loading folders...')}
        </div>
      ) : folders.length === 0 ? (
        <div className="card text-center py-12">
          <FolderOpen className="h-12 w-12 text-slate-300 mx-auto mb-3" />

          <h2 className="font-semibold text-slate-800 dark:text-white">
            {translate('No folders yet')}
          </h2>

          <p className="text-sm text-muted mt-1">
            {translate('Create your first folder to organize your files.')}
          </p>

          <button
            onClick={() => setShowNew(true)}
            className="btn-primary text-sm py-2 px-4 mt-4"
          >
            <FolderPlus className="h-4 w-4" />
            {translate('Create Your First Folder')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {folders.map((folder) => (
            <div key={folder.id} className="card-hover group">
              <div className="flex items-start justify-between mb-3">
                <div
                  className={cn(
                    'w-12 h-12 rounded-2xl flex items-center justify-center',
                    getFolderColor(folder.color),
                  )}
                >
                  <FolderOpen className="h-6 w-6 text-white" />
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void openShareDialog(folder)}
                    aria-label={`${translate('Share')} ${folder.name}`}
                    title={translate('Share with family')}
                    className="p-2 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => startRename(folder)}
                    disabled={renaming}
                    aria-label={`${translate('Rename')} ${folder.name}`}
                    title={translate('Rename folder')}
                    className="p-2 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <Link
                    href={`/dashboard/files?folderId=${encodeURIComponent(folder.id)}`}
                    aria-label={`${translate('Open')} ${folder.name}`}
                    title={translate('Open folder')}
                    className="p-2 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {editingFolderId === folder.id ? (
                <div className="space-y-2">
                  <input
                    autoFocus
                    type="text"
                    maxLength={255}
                    value={editingName}
                    onChange={(event) => setEditingName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void renameFolder(folder.id)
                      if (event.key === 'Escape') cancelRename()
                    }}
                    aria-label={translate('New folder name')}
                    className="input-field py-2"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void renameFolder(folder.id)}
                      disabled={!editingName.trim() || renaming}
                      className="btn-primary text-xs py-2 px-3 disabled:opacity-50"
                    >
                      {renaming ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      {translate('Save')}
                    </button>

                    <button
                      type="button"
                      onClick={cancelRename}
                      disabled={renaming}
                      className="text-xs px-3 py-2 rounded-xl text-muted hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {translate('Cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {folder.name}
                  </p>

                  <p className="text-xs text-muted mt-1">
                    {translate('Created {date}').replace('{date}', new Date(folder.createdAt).toLocaleDateString())}
                  </p>

                  <Link
                    href={`/dashboard/files?folderId=${encodeURIComponent(folder.id)}`}
                    className="inline-flex items-center gap-1 mt-3 text-xs text-primary-600 dark:text-primary-400"
                  >
                    <span>{translate('Open folder')}</span>
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Family sharing dialog */}
      {shareTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeShareDialog()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-folder-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-primary-100 dark:bg-primary-900/40 p-2">
                    <Share2 className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <h2
                    id="share-folder-title"
                    className="text-lg font-bold text-slate-900 dark:text-white"
                  >
                    {translate('Share folder')}
                  </h2>
                </div>
                <p className="text-sm text-muted mt-2 break-all">
                  {shareTarget.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeShareDialog}
                disabled={savingShare || revokingShare}
                aria-label={translate('Close sharing dialog')}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingShareData ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                {translate('Loading family information...')}
              </div>
            ) : (
              <>
                {shareError && (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                    {translate(shareError)}
                  </p>
                )}

                {shareSuccess && (
                  <p role="status" className="text-sm text-green-600 dark:text-green-400">
                    {translate(shareSuccess)}
                  </p>
                )}

                {shareInfo && (
                  <div className="rounded-xl border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                      <ShieldCheck className="h-5 w-5" />
                      <span className="font-semibold text-sm">
                        {translate('Folder is shared')}
                      </span>
                    </div>

                    <div className="text-sm text-slate-700 dark:text-slate-300">
                      <p>
                        {translate('Family')}: <strong>{shareInfo.familyName}</strong>
                      </p>
                      <p className="mt-1">
                        {translate('Permission')}:{' '}
                        <strong>
                          {shareInfo.permission === 'CONTRIBUTE'
                            ? 'Contributor'
                            : shareInfo.permission === 'MANAGE'
                              ? 'Manager'
                              : 'Viewer'}
                        </strong>
                      </p>
                      {shareInfo.expiresAt && (
                        <p className="mt-1 text-xs text-muted">
                          {translate('Expires {date}').replace('{date}', new Date(shareInfo.expiresAt).toLocaleString())}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void revokeFolderShare()}
                      disabled={revokingShare}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 dark:border-red-900 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
                    >
                      {revokingShare ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      {translate('Stop sharing')}
                    </button>
                  </div>
                )}

                {!shareInfo && (
                  <>
                    {families.length === 0 ? (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-center space-y-2">
                        <Users className="h-8 w-8 mx-auto text-slate-400" />
                        <p className="text-sm font-medium text-slate-800 dark:text-white">
                          {translate('No family groups available')}
                        </p>
                        <p className="text-xs text-muted">
                          {translate('You must be the Family Owner to share a folder. Create a family group first or check your family membership.')}
                        </p>
                        <Link
                          href="/dashboard/family"
                          className="inline-block text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                          {translate('Open family management')}
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2">
                          <label
                            htmlFor="share-family"
                            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                          >
                            {translate('Select family')}
                          </label>

                          <select
                            id="share-family"
                            value={selectedFamilyId}
                            onChange={(event) => setSelectedFamilyId(event.target.value)}
                            className="input-field py-2"
                          >
                            {families.map((family) => (
                              <option key={family.id} value={family.id}>
                                {family.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-2">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {translate('Choose access permission')}
                          </p>

                          <label className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-xl border p-3',
                            sharePermission === 'VIEW'
                              ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30'
                              : 'border-slate-200 dark:border-slate-700',
                          )}>
                            <input
                              type="radio"
                              name="folder-share-permission"
                              value="VIEW"
                              checked={sharePermission === 'VIEW'}
                              onChange={() => setSharePermission('VIEW')}
                              className="mt-1"
                            />
                            <span>
                              <span className="block text-sm font-semibold text-slate-800 dark:text-white">
                                {translate('Viewer')}
                              </span>
                              <span className="block text-xs text-muted mt-1">
                                {translate('Can view and download files in this folder.')}
                              </span>
                            </span>
                          </label>

                          <label className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-xl border p-3',
                            sharePermission === 'CONTRIBUTE'
                              ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30'
                              : 'border-slate-200 dark:border-slate-700',
                          )}>
                            <input
                              type="radio"
                              name="folder-share-permission"
                              value="CONTRIBUTE"
                              checked={sharePermission === 'CONTRIBUTE'}
                              onChange={() => setSharePermission('CONTRIBUTE')}
                              className="mt-1"
                            />
                            <span>
                              <span className="block text-sm font-semibold text-slate-800 dark:text-white">
                                {translate('Contributor')}
                              </span>
                              <span className="block text-xs text-muted mt-1">
                                {translate('Can view, download, upload, and modify shared content where supported.')}
                              </span>
                            </span>
                          </label>
                        </div>

                        <div className="flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3">
                          <Lock className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
                          <p className="text-xs text-muted">
                            {translate('Only this selected folder and its accessible contents are shared. Other personal folders remain private.')}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void createFolderShare()}
                          disabled={!selectedFamilyId || savingShare}
                          className="btn-primary w-full justify-center py-2.5 disabled:opacity-50"
                        >
                          {savingShare ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Share2 className="h-4 w-4" />
                          )}
                          {translate('Share folder')}
                        </button>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            <button
              type="button"
              onClick={closeShareDialog}
              disabled={savingShare || revokingShare}
              className="w-full rounded-xl px-4 py-2 text-sm text-muted hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              {translate('Close')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
