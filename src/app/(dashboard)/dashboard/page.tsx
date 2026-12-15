
import TranslatedText from '@/components/providers/TranslatedText'
import { FadeIn, HoverCard } from '@/components/ui/DashboardMotion'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  FileText,
  FolderOpen,
  HardDrive,
  Users,
  Star,
  Upload,
  Image as ImageIcon,
  Video,
  Music,
  Clock,
  Bell,
  ArrowRight,
  Plus,
  Archive,
} from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import RelativeTime from '@/components/dashboard/RelativeTime'

export const metadata: Metadata = {
  title: 'Dashboard',
}

function formatBytes(bytes: bigint): string {
  if (bytes <= BigInt(0)) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const value = Number(bytes)

  if (!Number.isFinite(value)) return 'Unavailable'

  const index = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  )

  return `${(value / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return ImageIcon
  if (mimeType.startsWith('video/')) return Video
  if (mimeType.startsWith('audio/')) return Music

  if (
    mimeType.includes('zip') ||
    mimeType.includes('compressed') ||
    mimeType.includes('archive') ||
    mimeType.includes('tar')
  ) {
    return Archive
  }

  return FileText
}

function getFileType(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'Image'
  if (mimeType.startsWith('video/')) return 'Video'
  if (mimeType.startsWith('audio/')) return 'Audio'

  if (
    mimeType.includes('zip') ||
    mimeType.includes('compressed') ||
    mimeType.includes('archive') ||
    mimeType.includes('tar')
  ) {
    return 'Archive'
  }

  if (mimeType.includes('pdf')) return 'PDF'
  if (mimeType.includes('word')) return 'Document'

  if (
    mimeType.includes('spreadsheet') ||
    mimeType.includes('excel')
  ) {
    return 'Spreadsheet'
  }

  return 'File'
}

export default async function DashboardPage() {
  const user = await getCurrentUser()

  if (!user) return null

  const now = new Date()

  // Active files owned by the current user.
  // Includes files stored in Supabase and Google Drive.
  const activeFiles = {
    userId: user.id,
    status: 'ACTIVE' as const,
    uploadCompletedAt: { not: null },
  }

  // All completed active files count toward the FamilyVault storage quota.
  const [
    totalFiles,
    folderCount,
    sharesCreated,
    favoriteCount,
    imageCount,
    videoCount,
    audioCount,
    documentCount,
    archiveCount,
    storageAggregate,
    recentFiles,
    notifications,
  ] = await Promise.all([
    prisma.file.count({
      where: activeFiles,
    }),

    prisma.folder.count({
      where: {
        userId: user.id,
      },
    }),

    prisma.share.count({
      where: {
        createdBy: user.id,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
    }),

prisma.favorite.count({
  where: {
    userId: user.id,
    file: {
      is: {
        status: 'ACTIVE',
        uploadCompletedAt: { not: null },
      },
    },
  },
}),

    prisma.file.count({
      where: {
        ...activeFiles,
        mimeType: {
          startsWith: 'image/',
        },
      },
    }),

    prisma.file.count({
      where: {
        ...activeFiles,
        mimeType: {
          startsWith: 'video/',
        },
      },
    }),

    prisma.file.count({
      where: {
        ...activeFiles,
        mimeType: {
          startsWith: 'audio/',
        },
      },
    }),

    prisma.file.count({
      where: {
        ...activeFiles,
        OR: [
          { mimeType: { contains: 'pdf' } },
          { mimeType: { contains: 'word' } },
          { mimeType: { contains: 'document' } },
          { mimeType: { contains: 'text/' } },
          { mimeType: { contains: 'spreadsheet' } },
          { mimeType: { contains: 'presentation' } },
        ],
      },
    }),

    prisma.file.count({
      where: {
        ...activeFiles,
        OR: [
          { mimeType: { contains: 'zip' } },
          { mimeType: { contains: 'compressed' } },
          { mimeType: { contains: 'archive' } },
          { mimeType: { contains: 'tar' } },
        ],
      },
    }),

    prisma.file.aggregate({
      where: activeFiles,
      _sum: {
        size: true,
      },
    }),

    prisma.file.findMany({
      where: activeFiles,
      select: {
        id: true,
        name: true,
        size: true,
        mimeType: true,
        updatedAt: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
      take: 5,
    }),

    prisma.notification.findMany({
      where: {
        userId: user.id,
      },
      select: {
        id: true,
        title: true,
        message: true,
        isRead: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 4,
    }),
  ])
// Calculate total storage usage across all providers.
  const storageUsed = storageAggregate._sum.size ?? BigInt(0)
  const storageQuota = user.storageQuota

  const storagePercent =
    storageQuota > BigInt(0)
      ? Math.min(
          100,
          Math.round(
            (Number(storageUsed) / Number(storageQuota)) * 100
          )
        )
      : 0

  const stats = [
    {
      label: 'Your Files',
      value: totalFiles,
      icon: FileText,
      color:
        'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400',
      cardColor:
        'bg-blue-50 dark:bg-blue-950/40 border-blue-100 dark:border-blue-900/60',
      href: '/dashboard/files',
    },
    {
      label: 'Your Folders',
      value: folderCount,
      icon: FolderOpen,
      color:
        'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400',
      cardColor:
        'bg-purple-50 dark:bg-purple-950/40 border-purple-100 dark:border-purple-900/60',
      href: '/dashboard/folders',
    },
    {
      label: 'Active Shares',
      value: sharesCreated,
      icon: Users,
      color:
        'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400',
      cardColor:
        'bg-green-50 dark:bg-green-950/40 border-green-100 dark:border-green-900/60',
      href: '/dashboard/shared-by-me',
    },
    {
      label: 'Favorites',
      value: favoriteCount,
      icon: Star,
      color:
        'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-600 dark:text-yellow-400',
      cardColor:
        'bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-900/60',
      href: '/dashboard/favorites',
    },
  ]

  const quickLinks = [
    {
      label: 'Images',
      href: '/dashboard/images',
      icon: ImageIcon,
      count: imageCount,
      color: 'text-pink-600 dark:text-pink-400',
      cardColor:
        'bg-pink-50 border-pink-100 hover:bg-pink-100 dark:bg-pink-950/40 dark:border-pink-900/60 dark:hover:bg-pink-900/50',
    },
    {
      label: 'Videos',
      href: '/dashboard/videos',
      icon: Video,
      count: videoCount,
      color: 'text-purple-600 dark:text-purple-400',
      cardColor:
        'bg-purple-50 border-purple-100 hover:bg-purple-100 dark:bg-purple-950/40 dark:border-purple-900/60 dark:hover:bg-purple-900/50',
    },
    {
      label: 'Music & Audio',
      href: '/dashboard/music',
      icon: Music,
      count: audioCount,
      color: 'text-orange-600 dark:text-orange-400',
      cardColor:
        'bg-orange-50 border-orange-100 hover:bg-orange-100 dark:bg-orange-950/40 dark:border-orange-900/60 dark:hover:bg-orange-900/50',
    },
    {
      label: 'Documents',
      href: '/dashboard/documents',
      icon: FileText,
      count: documentCount,
      color: 'text-blue-600 dark:text-blue-400',
      cardColor:
        'bg-blue-50 border-blue-100 hover:bg-blue-100 dark:bg-blue-950/40 dark:border-blue-900/60 dark:hover:bg-blue-900/50',
    },
    {
      label: 'Archives',
      href: '/dashboard/archives',
      icon: Archive,
      count: archiveCount,
      color: 'text-amber-600 dark:text-amber-400',
      cardColor:
        'bg-amber-50 border-amber-100 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-900/60 dark:hover:bg-amber-900/50',
    },
    {
      label: 'Recent',
      href: '/dashboard/recent',
      icon: Clock,
      count: recentFiles.length,
      color: 'text-slate-700 dark:text-slate-200',
      cardColor:
        'bg-gray-200 border-gray-300 hover:bg-gray-300 dark:bg-gray-700 dark:border-gray-600 dark:hover:bg-gray-600',
    },
  ]

  return (
    <div className="space-y-6">

      {/* Welcome */}
      <FadeIn>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
             <TranslatedText text="Dashboard Overview" />
            </h1>

            <p className="mt-1 text-sm text-muted">
             <TranslatedText text={`Welcome back, ${user.name}. Here is your storage overview.`} />
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/folders?new=true"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
            >
              <Plus className="h-4 w-4" />
             <TranslatedText text="New Folder" />
            </Link>

            <Link
              href="/dashboard/files?upload=true"
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm"
            >
              <Upload className="h-4 w-4" />
              <TranslatedText text="Upload Files" />
            </Link>
          </div>
        </div>
      </FadeIn>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(
          ({ label, value, icon: Icon, color, cardColor, href }, index) => (
            <FadeIn key={label} delay={index * 0.08}>
              <HoverCard>
                <Link
                  href={href}
                  className={`card block h-full border transition-all duration-300 hover:shadow-md ${cardColor}`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1" />
                  </div>

                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                   {value.toLocaleString()}
                  </p>

                  <p className="text-sm text-muted">
                    <TranslatedText text={label} />
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    <TranslatedText text="Current total" />
                  </p>
                </Link>
              </HoverCard>
            </FadeIn>
          )
        )}
      </div>

      {/* Storage and Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Storage and Categories */}
        <FadeIn delay={0.15} className="lg:col-span-2">
          <HoverCard>
            <div className="card h-full space-y-5 border border-cyan-100 bg-cyan-50 dark:border-cyan-900/60 dark:bg-cyan-950/30">

              {/* Storage Heading */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-100 text-cyan-600 dark:bg-cyan-900/50 dark:text-cyan-400">
                    <HardDrive className="h-5 w-5" />
                  </div>

                  <h2 className="font-bold text-slate-900 dark:text-white">
                    <TranslatedText text="FamilyVault Storage Usage" />
                  </h2>
                </div>

                <Link
                  href="/dashboard/storage"
                  className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  <TranslatedText text="Manage" />
                </Link>
              </div>

              {/* Storage Progress */}
              <div className="space-y-3">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-muted">
                    <TranslatedText text="Used: {size}" replacements={{ size: formatBytes(storageUsed) }} />
                  </span>

                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    <TranslatedText text="{size} total" replacements={{ size: formatBytes(storageQuota) }} />
                  </span>
                </div>

                <div
                  className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                  role="progressbar"
                  aria-valuenow={storagePercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-labelledby="familyvault-storage-usage-label"
                >
                  <TranslatedText id="familyvault-storage-usage-label" className="sr-only" text="FamilyVault storage usage" />
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all duration-700 ease-out"
                    style={{ width: `${storagePercent}%` }}
                  />
                </div>

<p className="text-xs text-muted">
  <TranslatedText text="{percent}% of your FamilyVault storage quota used." replacements={{ percent: storagePercent }} />
</p>
              </div>

              {/* Quick Access */}
              <div>
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
                    <FolderOpen className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white">
                      <TranslatedText text="Quick Access" />
                    </h2>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <TranslatedText text="Browse your files by category" />
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {quickLinks.map(
                    ({ label, href, icon: Icon, count, color, cardColor }, index) => (
                      <FadeIn key={href} delay={index * 0.06}>
                        <HoverCard>
                          <Link
                            href={href}
                            className={`group flex h-full items-center gap-3 rounded-xl border p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${cardColor}`}
                          >
                            <Icon
                              className={`h-5 w-5 flex-shrink-0 ${color}`}
                            />

                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                                <TranslatedText text={label} />
                              </p>

                              <p className="mt-1 text-xs text-muted">
                              {count.toLocaleString()} <TranslatedText text="files" />
                              </p>
                            </div>

                            <ArrowRight className="ml-auto h-3.5 w-3.5 flex-shrink-0 text-slate-400 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
                          </Link>
                        </HoverCard>
                      </FadeIn>
                    )
                  )}
                </div>
              </div>
            </div>
          </HoverCard>
        </FadeIn>

        {/* Notifications */}
        <FadeIn delay={0.25}>
          <HoverCard>
            <div className="card h-full space-y-3 border border-violet-100 bg-violet-50 dark:border-violet-900/60 dark:bg-violet-950/30">

              {/* Notifications Heading */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-900/50 dark:text-violet-400">
                    <Bell className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white">
                      <TranslatedText text="Notifications" />
                    </h2>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <TranslatedText text="Recent activity" />
                    </p>
                  </div>
                </div>

                <Link
                  href="/dashboard/notifications"
                  className="whitespace-nowrap text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  <TranslatedText text="View all" />
                </Link>
              </div>

              {/* Notification List */}
              {notifications.length === 0 ? (
                <div className="py-8 text-center">
                  <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />

                  <p className="text-sm text-muted">
                    <TranslatedText text="No notifications yet." />
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {notifications.map((notification, index) => (
                    <FadeIn key={notification.id} delay={index * 0.07}>
                      <div
                        className={`flex items-start gap-2.5 rounded-xl p-3 transition-colors ${
                          !notification.isRead
                            ? 'border border-violet-100 bg-white/70 dark:border-violet-900/50 dark:bg-violet-900/20'
                            : 'hover:bg-white/60 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <Bell className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-500" />

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            <TranslatedText text={notification.title} />
                          </p>

                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                            <TranslatedText text={notification.message} />
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            <RelativeTime date={notification.createdAt} />
                          </p>
                        </div>

                        {!notification.isRead && (
                          <span
                            className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-violet-500"
                            aria-labelledby={`unread-notification-${notification.id}`}
                          />
                        )}
                        {!notification.isRead && <TranslatedText id={`unread-notification-${notification.id}`} className="sr-only" text="Unread notification" />}
                      </div>
                    </FadeIn>
                  ))}
                </div>
              )}

              <Link
                href="/dashboard/notifications"
                className="flex items-center justify-center gap-1 border-t border-violet-100 pt-3 text-xs font-medium text-violet-600 transition-colors hover:text-violet-800 dark:border-violet-900/50 dark:text-violet-400 dark:hover:text-violet-300"
              >
                <TranslatedText text="All notifications" />
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </HoverCard>
        </FadeIn>
      </div>

      {/* Recently Updated Files */}
      <FadeIn delay={0.3}>
        <div className="card border border-blue-100 bg-blue-50 dark:border-blue-900/60 dark:bg-blue-950/30">

          {/* Recent Files Heading */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400">
                <FileText className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  <TranslatedText text="Recently Updated Files" />
                </h2>

                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <TranslatedText text="Your five most recently modified active files" />
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/recent"
              className="flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
            >
              <TranslatedText text="View all" />
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Empty State */}
          {recentFiles.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-500 dark:bg-blue-900/40 dark:text-blue-400">
                <HardDrive className="h-7 w-7" />
              </div>

              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                <TranslatedText text="No files uploaded yet" />
              </p>

              <p className="mt-1 text-xs text-muted">
                <TranslatedText text="Upload your first file to see it here." />
              </p>

              <Link
                href="/dashboard/files?upload=true"
                className="btn-primary mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm"
              >
                <Upload className="h-4 w-4" />
                <TranslatedText text="Upload Files" />
              </Link>
            </div>
          ) : (
            /* Recent Files Table */
            <div className="overflow-x-auto rounded-xl border border-blue-100 bg-white/70 dark:border-blue-900/50 dark:bg-slate-900/40">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-blue-100 bg-blue-50/80 dark:border-blue-900/50 dark:bg-blue-950/40">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <TranslatedText text="Name" />
                    </th>

                    <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:table-cell">
                      <TranslatedText text="Type" />
                    </th>

                    <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 md:table-cell">
                      <TranslatedText text="Size" />
                    </th>

                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <TranslatedText text="Last updated" />
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-blue-50 dark:divide-slate-700/50">
                  {recentFiles.map((file) => {
                    const Icon = getFileIcon(file.mimeType)

                    return (
                      <tr
                        key={file.id}
                        className="transition-colors hover:bg-blue-50/80 dark:hover:bg-blue-950/30"
                      >
                        <td className="px-4 py-3 pr-4">
                          <Link
                            href="/dashboard/files"
                            className="group flex items-center gap-3"
                          >
                            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 transition-colors group-hover:bg-blue-200 dark:bg-blue-900/50 dark:text-blue-400 dark:group-hover:bg-blue-900">
                              <Icon className="h-4 w-4" />
                            </div>

                            <span className="max-w-[200px] truncate font-medium text-slate-800 group-hover:text-blue-600 dark:text-slate-200 dark:group-hover:text-blue-400">
                              <TranslatedText text={file.name} />
                            </span>
                          </Link>
                        </td>

                        <td className="hidden px-4 py-3 pr-4 sm:table-cell">
                          <span className="badge bg-slate-100 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-400">
                            <TranslatedText text={getFileType(file.mimeType)} />
                          </span>
                        </td>

                        <td className="hidden px-4 py-3 pr-4 text-muted md:table-cell">
                          <TranslatedText text={formatBytes(file.size)} />
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                          <RelativeTime date={file.updatedAt} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </FadeIn>
    </div>
  )
}
