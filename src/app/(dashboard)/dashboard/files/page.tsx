'use client'

import { supabase } from '@/lib/supabase'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Upload,
  Grid,
  List,
  Search,
  FolderPlus,
  Download,
  Trash2,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  Loader2,
  RefreshCw,
  Star,
  Share2,
  X,
  Users,
  Check,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'
import { useLanguage } from '../../../../components/providers/LanguageProvider'

type FileItem = {
  id: string
  name: string
  originalName: string
  size: string
  mimeType: string
  updatedAt: string
}

type FolderItem = {
  id: string
  name: string
  parentId: string | null
  color?: string | null
}

type FamilyItem = {
  id: string
  name: string
  role: string
  memberCount?: number
}

type GlobalSearchEvent = CustomEvent<{ query: string }>
type SharePermission = 'VIEW' | 'CONTRIBUTE'

/**
 * Safely read JSON returned by an API endpoint.
 * Provides a useful error if the response is empty or invalid.
 */
async function readApiJson(
  response: Response,
  endpoint: string
): Promise<any> {
  const responseText = await response.text()

  if (!responseText.trim()) {
    throw new Error(
      `${endpoint} returned an empty response (HTTP ${response.status}). Check the server terminal for details.`
    )
  }

  try {
    return JSON.parse(responseText)
  } catch {
    throw new Error(
      `${endpoint} returned an invalid response (HTTP ${response.status}). Check the API route and server terminal.`
    )
  }
}

function formatBytes(size: string) {
  const value = Number(size)

  if (!value || !Number.isFinite(value)) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']

  const index = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  )

  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) {
    return <ImageIcon className="h-5 w-5 text-pink-500" />
  }

  if (mimeType.startsWith('video/')) {
    return <Video className="h-5 w-5 text-purple-500" />
  }

  if (mimeType.startsWith('audio/')) {
    return <Music className="h-5 w-5 text-orange-500" />
  }

  if (mimeType.includes('zip') || mimeType.includes('compressed')) {
    return <Archive className="h-5 w-5 text-amber-500" />
  }

  return <FileText className="h-5 w-5 text-blue-500" />
}

export default function FilesPage() {
  const { translate } = useLanguage()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  const [view, setView] = useState<'grid' | 'list'>('list')
  const [search, setSearch] = useState('')
  const [folderId, setFolderId] = useState<string | null>(null)
  const [globalSearch, setGlobalSearch] = useState(false)
  const [initialized, setInitialized] = useState(false)

  const [files, setFiles] = useState<FileItem[]>([])
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])

  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [working, setWorking] = useState(false)
  const [favoriteWorking, setFavoriteWorking] = useState<string | null>(null)
  const [deletingFile, setDeletingFile] = useState<string | null>(null)
  const [error, setError] = useState('')

  // Family sharing state
  const [shareTarget, setShareTarget] = useState<FileItem | null>(null)
  const [families, setFamilies] = useState<FamilyItem[]>([])
  const [selectedFamilyId, setSelectedFamilyId] = useState('')
  const [sharePermission, setSharePermission] =
    useState<SharePermission>('VIEW')
  const [loadingFamilies, setLoadingFamilies] = useState(false)
  const [creatingShare, setCreatingShare] = useState(false)
  const [shareError, setShareError] = useState('')
  const [shareSuccess, setShareSuccess] = useState('')

  // Read URL parameters when the page opens.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const urlSearch = params.get('search') ?? ''
    const urlFolder = params.get('folderId')

    setSearch(urlSearch)
    setFolderId(urlFolder)
    setGlobalSearch(Boolean(urlSearch.trim()))
    setInitialized(true)
  }, [])

  // Listen for searches submitted from the dashboard header.
  useEffect(() => {
    const handleGlobalSearch = (event: Event) => {
      const customEvent = event as GlobalSearchEvent
      const query = customEvent.detail?.query ?? ''

      setSearch(query)
      setGlobalSearch(Boolean(query.trim()))
      setFolderId(null)
      setSelected([])
      setError('')
    }

    window.addEventListener('familyvault:global-search', handleGlobalSearch)

    return () => {
      window.removeEventListener(
        'familyvault:global-search',
        handleGlobalSearch
      )
    }
  }, [])

  // Navigate into a folder.
  const openFolder = (id: string) => {
    setSelected([])
    setSearch('')
    setGlobalSearch(false)
    setFolderId(id)

    router.push(`/dashboard/files?folderId=${encodeURIComponent(id)}`)
  }

  // Return to the root folder.
  const goToRoot = () => {
    setSelected([])
    setSearch('')
    setGlobalSearch(false)
    setFolderId(null)

    router.push('/dashboard/files')
  }

  // Load files and folders for the current location.
  const loadFiles = useCallback(async () => {
    if (!initialized) return

    setLoading(true)
    setError('')

    try {
      const fileParams = new URLSearchParams({ limit: '100' })

      if (globalSearch) {
        fileParams.set('search', search.trim())
      } else {
        fileParams.set('folderId', folderId ?? 'root')

        if (search.trim()) {
          fileParams.set('search', search.trim())
        }
      }

      const folderUrl = globalSearch
        ? `/api/folders?search=${encodeURIComponent(search.trim())}`
        : folderId
          ? `/api/folders?parentId=${encodeURIComponent(folderId)}`
          : '/api/folders'

      const [filesResponse, foldersResponse] = await Promise.all([
        fetch(`/api/files?${fileParams.toString()}`, {
          credentials: 'same-origin',
          cache: 'no-store',
        }),
        fetch(folderUrl, {
          credentials: 'same-origin',
          cache: 'no-store',
        }),
      ])

      const [filesResult, foldersResult] = await Promise.all([
        readApiJson(filesResponse, '/api/files'),
        readApiJson(foldersResponse, '/api/folders'),
      ])

      if (!filesResponse.ok) {
        throw new Error(filesResult.error ?? 'Unable to load files.')
      }

      if (!foldersResponse.ok) {
        throw new Error(foldersResult.error ?? 'Unable to load folders.')
      }

      setFiles(
        Array.isArray(filesResult.files) ? filesResult.files : []
      )

      setFolders(
        Array.isArray(foldersResult.folders)
          ? foldersResult.folders
          : []
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load files.'
      )
      setFiles([])
      setFolders([])
    } finally {
      setLoading(false)
    }
  }, [initialized, folderId, search, globalSearch])

  // Load favorites.
  const loadFavorites = useCallback(async () => {
    try {
      const response = await fetch('/api/favorites', {
        cache: 'no-store',
        credentials: 'same-origin',
      })

      const result = await readApiJson(response, '/api/favorites')

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to load favorites.')
      }

      const ids = Array.isArray(result.favorites)
        ? result.favorites
            .map((favorite: { file?: { id?: string } }) => favorite.file?.id)
            .filter((id: unknown): id is string => typeof id === 'string')
        : []

      setFavoriteIds(ids)
    } catch (err) {
      console.error('Unable to load favorite status:', err)
    }
  }, [])

  useEffect(() => {
    if (initialized) {
      void loadFiles()
    }
  }, [initialized, loadFiles])

  useEffect(() => {
    void loadFavorites()
  }, [loadFavorites])

  // Open the family sharing dialog.
  const openShareDialog = async (file: FileItem) => {
    setShareTarget(file)
    setSelectedFamilyId('')
    setSharePermission('VIEW')
    setShareError('')
    setShareSuccess('')
    setLoadingFamilies(true)

    try {
      const response = await fetch('/api/families', {
        cache: 'no-store',
        credentials: 'same-origin',
      })

      const result = await readApiJson(response, '/api/families')

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to load your families.')
      }

      const ownedFamilies: FamilyItem[] = Array.isArray(result.families)
        ? result.families.filter(
            (family: FamilyItem) => family.role === 'OWNER'
          )
        : []

      setFamilies(ownedFamilies)

      if (ownedFamilies.length > 0) {
        setSelectedFamilyId(ownedFamilies[0].id)
      }
    } catch (err) {
      setShareError(
        err instanceof Error ? err.message : 'Unable to load your families.'
      )
    } finally {
      setLoadingFamilies(false)
    }
  }

  const closeShareDialog = () => {
    if (creatingShare) return

    setShareTarget(null)
    setShareError('')
    setShareSuccess('')
  }

  // Create a family share.
  const createFamilyShare = async () => {
    if (!shareTarget || !selectedFamilyId || creatingShare) return

    setCreatingShare(true)
    setShareError('')
    setShareSuccess('')

    try {
      const response = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          type: 'FAMILY',
          fileId: shareTarget.id,
          familyId: selectedFamilyId,
          permission: sharePermission,
        }),
      })

      const result = await readApiJson(response, '/api/share')

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to share this file.')
      }

      setShareSuccess('File shared successfully with your family!')
    } catch (err) {
      setShareError(
        err instanceof Error ? err.message : 'Unable to share this file.'
      )
    } finally {
      setCreatingShare(false)
    }
  }

  // Upload files using the storage provider selected in Settings.
  const uploadFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? [])
    event.target.value = ''

    if (selectedFiles.length === 0) return

    setUploading(true)
    setError('')

    try {
      for (const file of selectedFiles) {
        const contentType = file.type || 'application/octet-stream'

        const createResponse = await fetch('/api/files/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            filename: file.name,
            contentType,
            size: file.size,
            ...(folderId ? { folderId } : {}),
          }),
        })

        const upload = await readApiJson(
          createResponse,
          '/api/files/upload-url'
        )

        if (!createResponse.ok) {
          throw new Error(
            upload.error ?? `Unable to prepare ${file.name} for upload.`
          )
        }

        if (!upload.provider) {
          throw new Error(
            `Invalid storage provider response for ${file.name}.`
          )
        }

        let fileId: string

        if (upload.provider === 'GOOGLE_DRIVE') {
          const formData = new FormData()
          formData.append('file', file)

          if (folderId) {
            formData.append('folderId', folderId)
          }

          const driveResponse = await fetch(
            '/api/files/upload-google-drive',
            {
              method: 'POST',
              body: formData,
            }
          )

          const driveResult = await readApiJson(
            driveResponse,
            '/api/files/upload-google-drive'
          )

          if (!driveResponse.ok) {
            throw new Error(
              driveResult.error ??
                `Google Drive upload failed for ${file.name}.`
            )
          }

          if (!driveResult.fileId) {
            throw new Error(
              `Google Drive did not return a file ID for ${file.name}.`
            )
          }

          fileId = driveResult.fileId
        } else if (upload.provider === 'SUPABASE') {
          if (!upload.fileId || !upload.path || !upload.token) {
            throw new Error(
              `Invalid Supabase upload response for ${file.name}.`
            )
          }

          fileId = upload.fileId

          const { error: uploadError } = await supabase.storage
            .from('familyvault-files')
            .uploadToSignedUrl(upload.path, upload.token, file, {
              contentType,
              upsert: false,
            })

          if (uploadError) {
            await fetch(`/api/files/${fileId}`, {
              method: 'DELETE',
              credentials: 'same-origin',
            })

            throw new Error(
              translate('Upload failed for {name}: {error}')
                .replace('{name}', file.name)
                .replace('{error}', uploadError.message)
            )
          }
        } else {
          throw new Error(
            `Unsupported storage provider: ${upload.provider}`
          )
        }

        const completeResponse = await fetch(
          '/api/files/upload-complete',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ fileId }),
          }
        )

        const completion = await readApiJson(
          completeResponse,
          '/api/files/upload-complete'
        )

        if (!completeResponse.ok) {
          throw new Error(
            completion.error ??
              `Unable to complete the upload for ${file.name}.`
          )
        }
      }

      await loadFiles()
      await loadFavorites()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Upload failed. Please try again.'
      )
      await loadFiles()
    } finally {
      setUploading(false)
    }
  }

  // Download a file.
  const downloadFile = async (id: string) => {
    setError('')

    try {
      const response = await fetch(`/api/files/${id}/download`, {
        credentials: 'same-origin',
      })

      const result = await readApiJson(
        response,
        '/api/files/[id]/download'
      )

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to download this file.')
      }

      if (!result.url) {
        throw new Error('The download URL was not returned.')
      }

      window.location.assign(result.url)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to download this file.'
      )
    }
  }

  // Add or remove a file from favorites.
  const toggleFavorite = async (fileId: string) => {
    setFavoriteWorking(fileId)
    setError('')

    const isFavorite = favoriteIds.includes(fileId)

    try {
      const response = isFavorite
        ? await fetch(
            `/api/favorites?fileId=${encodeURIComponent(fileId)}`,
            {
              method: 'DELETE',
              credentials: 'same-origin',
            }
          )
        : await fetch('/api/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ fileId }),
          })

      const result = await readApiJson(response, '/api/favorites')

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to update favorite.')
      }

      setFavoriteIds((current) =>
        isFavorite
          ? current.filter((id) => id !== fileId)
          : [...current, fileId]
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update favorite.'
      )
    } finally {
      setFavoriteWorking(null)
    }
  }

  // Move one file to Trash.
  const deleteFile = async (fileId: string) => {
    if (deletingFile || working) return

    setDeletingFile(fileId)
    setError('')

    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })

      const result = await readApiJson(response, '/api/files/[id]')

      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to move file to trash.')
      }

      setFiles((current) =>
        current.filter((file) => file.id !== fileId)
      )
      setSelected((current) =>
        current.filter((id) => id !== fileId)
      )
      setFavoriteIds((current) =>
        current.filter((id) => id !== fileId)
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to move file to trash.'
      )
    } finally {
      setDeletingFile(null)
    }
  }

  // Move selected files to Trash.
  const deleteSelected = async () => {
    if (working || deletingFile) return

    setWorking(true)
    setError('')

    try {
      const results = await Promise.all(
        selected.map((id) =>
          fetch(`/api/files/${id}`, {
            method: 'DELETE',
            credentials: 'same-origin',
          })
        )
      )

      const failed = results.find((response) => !response.ok)

      if (failed) {
        const result = await readApiJson(
          failed,
          'Bulk file deletion'
        )

        throw new Error(
          result.error ?? 'Some selected files could not be moved to trash.'
        )
      }

      setSelected([])
      await loadFiles()
      await loadFavorites()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete selected files.'
      )
    } finally {
      setWorking(false)
    }
  }

  const toggleSelect = (id: string) => {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id]
    )
  }

  const renderFavoriteButton = (file: FileItem) => {
    const isFavorite = favoriteIds.includes(file.id)
    const isWorking = favoriteWorking === file.id

    return (
      <button
        type="button"
        onClick={() => void toggleFavorite(file.id)}
        disabled={isWorking || deletingFile === file.id}
        title={translate(isFavorite ? 'Remove from favorites' : 'Add to favorites')}
        aria-label={
          isFavorite
            ? `Remove ${file.name} from favorites`
            : `Add ${file.name} to favorites`
        }
        aria-pressed={isFavorite}
        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-yellow-50 hover:text-yellow-500 disabled:opacity-50 dark:hover:bg-slate-600"
      >
        {isWorking ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Star
            className={cn(
              'h-4 w-4',
              isFavorite && 'fill-yellow-400 text-yellow-400'
            )}
          />
        )}
      </button>
    )
  }

  const renderShareButton = (file: FileItem) => (
    <button
      type="button"
      onClick={() => void openShareDialog(file)}
      disabled={Boolean(deletingFile) || creatingShare}
      aria-label={`${translate('Share')} ${file.name} ${translate('with family')}`}
      title={translate('Share with family')}
      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-primary-50 hover:text-primary-600 disabled:opacity-50 dark:hover:bg-slate-600 dark:hover:text-primary-400"
    >
      <Share2 className="h-4 w-4" />
    </button>
  )

  const renderDeleteButton = (file: FileItem) => {
    const isDeleting = deletingFile === file.id

    return (
      <button
        type="button"
        onClick={() => void deleteFile(file.id)}
        disabled={isDeleting || Boolean(deletingFile) || working}
        aria-label={`${translate('Move')} ${file.name} ${translate('to trash')}`}
        title={translate('Move to trash')}
        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-600"
      >
        {isDeleting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </button>
    )
  }

  return (
    <div className="space-y-4">
      {/* Page heading and upload controls */}
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('My Files')}
          </h1>

          {globalSearch && search.trim() && (
            <p className="mt-1 text-sm text-muted">
              {translate('Search results across all your folders for "{search}"').replace('{search}', search)}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Link
            href="/dashboard/folders"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
          >
            <FolderPlus className="h-4 w-4" />
            {translate('New Folder')}
          </Link>

          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={uploadFiles}
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {translate(uploading ? 'Uploading…' : 'Upload')}
          </button>
        </div>
      </div>

      {/* Search, view selection and refresh */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="text"
            placeholder={translate('Search files...')}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setGlobalSearch(false)
            }}
            className="input-field py-2 pl-10"
          />
        </div>

        <div className="flex overflow-hidden rounded-xl border border-slate-200 dark:border-slate-600">
          <button
            type="button"
            aria-label={translate('List view')}
            onClick={() => setView('list')}
            className={cn(
              'p-2',
              view === 'list'
                ? 'bg-primary-600 text-white'
                : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
            )}
          >
            <List className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label={translate('Grid view')}
            onClick={() => setView('grid')}
            className={cn(
              'p-2',
              view === 'grid'
                ? 'bg-primary-600 text-white'
                : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
            )}
          >
            <Grid className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          aria-label={translate('Refresh files')}
          onClick={() => {
            void loadFiles()
            void loadFavorites()
          }}
          disabled={loading}
          className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-700"
        >
          <RefreshCw
            className={cn('h-4 w-4', loading && 'animate-spin')}
          />
        </button>
      </div>

      {/* Error message */}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {translate(error)}
        </p>
      )}

      {/* Bulk selection toolbar */}
      {selected.length > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-primary-200 bg-primary-50 p-3 dark:border-primary-800 dark:bg-primary-900/20">
          <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
            {selected.length} selected
          </span>

          <button
            type="button"
            onClick={() => void deleteSelected()}
            disabled={working || Boolean(deletingFile)}
            className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
          >
            {working ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            {translate('Move to trash')}
          </button>

          <button
            type="button"
            onClick={() => setSelected([])}
            className="ml-auto text-xs text-slate-400 hover:text-slate-600"
          >
            {translate('Clear')}
          </button>
        </div>
      )}

      {/* Folder and file contents */}
      {loading ? (
        <div className="card flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          {translate('Loading folders and files…')}
        </div>
      ) : folders.length === 0 && files.length === 0 ? (
        <div className="card py-12 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-slate-300" />

          <p className="text-muted">
            {translate(search
              ? 'No files or folders match your search.'
              : 'This folder is empty.')}
          </p>

          {folderId && (
            <button
              type="button"
              onClick={goToRoot}
              className="mt-3 text-sm font-medium text-primary-600 hover:underline"
            >
              {translate('Back to My Files')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Folder navigation */}
          {folderId && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToRoot}
                className="text-sm text-primary-600 hover:underline"
              >
                {translate('My Files')}
              </button>

              <span className="text-muted">/</span>

              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {translate('Shared or selected folder')}
              </span>
            </div>
          )}

          {/* Subfolders */}
          {folders.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                {translate('Folders ({count})').replace('{count}', String(folders.length))}
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {folders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => openFolder(folder.id)}
                    className="card flex items-center gap-3 text-left transition-all hover:border-primary-500 hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-900/20">
                      <FolderPlus className="h-5 w-5 text-amber-500" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        {folder.name}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {translate('Open folder')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Files */}
          {files.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                {translate('Files ({count})').replace('{count}', String(files.length))}
              </h2>

              {view === 'grid' ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className={cn(
                        'card-hover relative p-4 text-center',
                        selected.includes(file.id) &&
                          'ring-2 ring-primary-500'
                      )}
                    >
                      <div className="absolute right-2 top-2 flex items-center gap-1">
                        {renderShareButton(file)}
                        {renderFavoriteButton(file)}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSelect(file.id)}
                        className="w-full pt-5"
                      >
                        <div className="mb-2 flex justify-center">
                          {getFileIcon(file.mimeType)}
                        </div>

                        <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                          {file.name}
                        </p>

                        <p className="mt-0.5 text-xs text-muted">
                          {formatBytes(file.size)}
                        </p>
                      </button>

                      <div className="mt-3 flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => void downloadFile(file.id)}
                          className="inline-flex items-center gap-1 text-xs text-primary-600 hover:underline"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {translate('Download')}
                        </button>

                        {renderDeleteButton(file)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card overflow-hidden p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-700/50">
                        <tr>
                          <th className="p-4 text-left">
                            <input
                              aria-label={translate('Select all files')}
                              type="checkbox"
                              checked={
                                files.length > 0 &&
                                files.every((file) =>
                                  selected.includes(file.id)
                                )
                              }
                              onChange={(event) =>
                                setSelected(
                                  event.target.checked
                                    ? files.map((file) => file.id)
                                    : []
                                )
                              }
                            />
                          </th>

                          <th className="p-4 text-left">{translate('Name')}</th>
                          <th className="hidden p-4 text-left sm:table-cell">
                            {translate('Type')}
                          </th>
                          <th className="hidden p-4 text-left md:table-cell">
                            {translate('Size')}
                          </th>
                          <th className="hidden p-4 text-left lg:table-cell">
                            {translate('Modified')}
                          </th>
                          <th className="p-4" />
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                        {files.map((file) => (
                          <tr
                            key={file.id}
                            className={cn(
                              'group transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30',
                              selected.includes(file.id) &&
                                'bg-primary-50 dark:bg-primary-900/10'
                            )}
                          >
                            <td className="p-4">
                              <input
                                aria-label={`${translate('Select')} ${file.name}`}
                                type="checkbox"
                                checked={selected.includes(file.id)}
                                onChange={() => toggleSelect(file.id)}
                              />
                            </td>

                            <td className="p-4">
                              <div className="flex items-center gap-2.5">
                                {getFileIcon(file.mimeType)}
                                <span className="max-w-[180px] truncate font-medium text-slate-800 dark:text-slate-200">
                                  {file.name}
                                </span>
                              </div>
                            </td>

                            <td className="hidden p-4 sm:table-cell">
                              {file.mimeType}
                            </td>

                            <td className="hidden p-4 md:table-cell">
                              {formatBytes(file.size)}
                            </td>

                            <td className="hidden p-4 lg:table-cell">
                              {new Date(file.updatedAt).toLocaleDateString()}
                            </td>

                            <td className="p-4">
                              <div className="flex items-center gap-1">
                                {renderShareButton(file)}
                                {renderFavoriteButton(file)}

                                <button
                                  type="button"
                                  onClick={() => void downloadFile(file.id)}
                                  title={translate('Download')}
                                  className="rounded-lg p-1.5 text-slate-400 hover:text-primary-600"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>

                                {renderDeleteButton(file)}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Family sharing dialog */}
      {shareTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeShareDialog()
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-dialog-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
                  <Share2 className="h-5 w-5" />
                </div>

                <h2
                  id="share-dialog-title"
                  className="text-lg font-semibold text-slate-900 dark:text-white"
                >
                  {translate('Share with family')}
                </h2>

                <p className="mt-1 max-w-[300px] truncate text-sm text-slate-500 dark:text-slate-400">
                  {shareTarget.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeShareDialog}
                disabled={creatingShare}
                aria-label={translate('Close sharing dialog')}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingFamilies ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                {translate('Loading your families…')}
              </div>
            ) : families.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-900/40">
                <Users className="mx-auto mb-2 h-8 w-8 text-slate-400" />

                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {translate('No family groups available')}
                </p>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {translate('You must be the Family Owner to share files with a family.')}
                </p>

                <Link
                  href="/dashboard/family"
                  onClick={closeShareDialog}
                  className="mt-3 inline-flex text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  {translate('Open Family Dashboard')}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="share-family"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {translate('Choose family')}
                  </label>

                  <select
                    id="share-family"
                    value={selectedFamilyId}
                    onChange={(event) =>
                      setSelectedFamilyId(event.target.value)
                    }
                    disabled={creatingShare}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  >
                    {families.map((family) => (
                      <option key={family.id} value={family.id}>
                        {family.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="share-permission"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {translate('Permission')}
                  </label>

                  <select
                    id="share-permission"
                    value={sharePermission}
                    onChange={(event) =>
                      setSharePermission(
                        event.target.value as SharePermission
                      )
                    }
                    disabled={creatingShare}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="VIEW">
                      {translate('Viewer — view and download')}
                    </option>
                    <option value="CONTRIBUTE">
                      {translate('Contributor — view, download and contribute')}
                    </option>
                  </select>

                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {translate("Members' family roles still limit what they can do.")}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-900/50 dark:text-slate-400">
                  {translate("Sharing gives eligible members access to this file. It does not transfer ownership or change the original owner's storage quota.")}
                </div>
              </div>
            )}

            {shareError && (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400"
              >
                {translate(shareError)}
              </p>
            )}

            {shareSuccess && (
              <p
                role="status"
                className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-400"
              >
                <Check className="h-4 w-4 shrink-0" />
                {translate(shareSuccess)}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeShareDialog}
                disabled={creatingShare}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                {translate(shareSuccess ? 'Close' : 'Cancel')}
              </button>

              {families.length > 0 && !shareSuccess && (
                <button
                  type="button"
                  onClick={() => void createFamilyShare()}
                  disabled={
                    creatingShare ||
                    loadingFamilies ||
                    !selectedFamilyId
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingShare && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {translate(creatingShare ? 'Sharing…' : 'Share file')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
