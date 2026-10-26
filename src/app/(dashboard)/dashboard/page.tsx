import type { Metadata } from 'next'
import Link from 'next/link'
import {
  FileText, FolderOpen, HardDrive, Users, Star, Upload,
  Image as ImageIcon, Video, Music, Clock, Bell, ArrowRight,
  TrendingUp, Plus
} from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const metadata: Metadata = { title: 'Dashboard' }

const statsIcons = [
  { label: 'Total Files', icon: FileText, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' },
  { label: 'Folders', icon: FolderOpen, color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' },
  { label: 'Shared', icon: Users, color: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' },
  { label: 'Favorites', icon: Star, color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400' },
]

const quickLinks = [
  { label: 'Images', href: '/dashboard/images', icon: ImageIcon, count: null, color: 'text-pink-500' },
  { label: 'Videos', href: '/dashboard/videos', icon: Video, count: null, color: 'text-purple-500' },
  { label: 'Music', href: '/dashboard/music', icon: Music, count: null, color: 'text-orange-500' },
  { label: 'Documents', href: '/dashboard/documents', icon: FileText, count: null, color: 'text-blue-500' },
  { label: 'Recent', href: '/dashboard/recent', icon: Clock, count: null, color: 'text-slate-500' },
  { label: 'Family Space', href: '/dashboard/family', icon: Users, count: null, color: 'text-green-500' },
]

function formatBytes(bytes: bigint) {
  const value = Number(bytes)
  if (value === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`
}

function timeAgo(date: Date) {
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000))
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString()
}

function fileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return '📸'
  if (mimeType.startsWith('video/')) return '🎬'
  if (mimeType.startsWith('audio/')) return '🎵'
  if (mimeType.includes('zip') || mimeType.includes('compressed')) return '📦'
  return '📄'
}

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) return null

  const [totalFiles, folderCount, sharedCount, favoriteCount, recentFiles, notifications] = await Promise.all([
    prisma.file.count({ where: { userId: user.id, status: 'ACTIVE' } }),
    prisma.folder.count({ where: { userId: user.id } }),
    prisma.share.count({ where: { createdBy: user.id } }),
    prisma.favorite.count({ where: { userId: user.id } }),
    prisma.file.findMany({
      where: { userId: user.id, status: 'ACTIVE' },
      select: { id: true, name: true, size: true, mimeType: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 5,
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      select: { id: true, type: true, title: true, message: true, isRead: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
  ])
  const stats = [totalFiles, folderCount, sharedCount, favoriteCount]
  const storageUsed = Number(user.storageUsed)
  const storageQuota = Number(user.storageQuota)
  const storagePercent = storageQuota ? Math.min(100, Math.round(storageUsed / storageQuota * 100)) : 0

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard Overview</h1>
          <p className="text-muted text-sm mt-0.5">Here's what's happening with your storage</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/folders?new=true"
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
            <Plus className="h-4 w-4" />
            New Folder
          </Link>
          <Link href="/dashboard/files?upload=true" className="btn-primary text-sm py-2 px-4">
            <Upload className="h-4 w-4" />
            Upload Files
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsIcons.map(({ label, icon: Icon, color }, index) => (
          <div key={label} className="card">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats[index]}</p>
            <p className="text-sm text-muted">{label}</p>
            <p className="text-xs text-muted mt-1">Current total</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Storage */}
        <div className="card lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Storage Usage</h2>
            <Link href="/dashboard/storage" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">Manage</Link>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Used: {formatBytes(user.storageUsed)}</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">{formatBytes(user.storageQuota)} total</span>
            </div>
            <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full" style={{ width: `${storagePercent}%` }} />
            </div>
            <p className="text-xs text-muted">{storagePercent}% used</p>
          </div>
          {/* Quick links grid */}
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm mb-3">Browse by Category</h3>
            <div className="grid grid-cols-3 gap-2">
              {quickLinks.map(({ label, href, icon: Icon, count, color }) => (
                <Link key={href} href={href}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                  <Icon className={`h-4 w-4 ${color}`} />
                  <div>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{label}</p>
                    {count !== null && <p className="text-xs text-muted">{count} files</p>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Notifications</h2>
            <Link href="/dashboard/notifications" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">View all</Link>
          </div>
          <div className="space-y-2">
            {notifications.length === 0 ? <p className="text-sm text-muted">No notifications yet.</p> : notifications.map(notification => (
              <div key={notification.id} className={`flex items-start gap-2.5 p-2.5 rounded-xl transition-colors ${!notification.isRead ? 'bg-primary-50 dark:bg-primary-900/20' : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}>
                <Bell className="h-4 w-4 text-primary-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{notification.title}</p>
                  <p className="text-xs text-muted truncate">{notification.message}</p>
                  <p className="text-xs text-slate-400">{timeAgo(notification.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
          <Link href="/dashboard/notifications" className="flex items-center justify-center gap-1 text-xs text-primary-600 dark:text-primary-400 hover:underline pt-1">
            All notifications <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Recent Files */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 dark:text-white">Recent Files</h2>
          <Link href="/dashboard/recent" className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-700">
                <th className="text-left pb-3 text-xs font-semibold text-muted uppercase tracking-wider">Name</th>
                <th className="text-left pb-3 text-xs font-semibold text-muted uppercase tracking-wider hidden sm:table-cell">Type</th>
                <th className="text-left pb-3 text-xs font-semibold text-muted uppercase tracking-wider hidden md:table-cell">Size</th>
                <th className="text-left pb-3 text-xs font-semibold text-muted uppercase tracking-wider">Modified</th>
                <th className="pb-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {recentFiles.map(file => (
                <tr key={file.id} className="group hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{fileIcon(file.mimeType)}</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{file.name}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 hidden sm:table-cell">
                    <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs capitalize">{file.mimeType.split('/')[0]}</span>
                  </td>
                  <td className="py-3 pr-4 text-muted hidden md:table-cell">{formatBytes(file.size)}</td>
                  <td className="py-3 text-muted">{timeAgo(file.updatedAt)}</td>
                  <td className="py-3" />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
