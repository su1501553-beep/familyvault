
import type { Metadata } from 'next'
import { HardDrive, TrendingUp, AlertTriangle } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import TranslatedText from '@/components/providers/TranslatedText'

export const metadata: Metadata = { title: 'Storage Management' }

const GB = 1024 ** 3

function formatBytes(bytes: number | bigint) {
  const value = Number(bytes)

  if (!Number.isFinite(value) || value <= 0) return '0 Bytes'

  const units = ['Bytes', 'GB', 'TB', 'PB']
  if (value < GB) {
    return `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} Bytes`
  }

  const exponent = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  )

  return `${(value / 1024 ** exponent).toFixed(2)} ${units[exponent]}`
}

function formatQuota(bytes: bigint) {
  const value = Number(bytes)

  if (value <= 0) return 'No quota'

  const gb = value / GB

  return `${Number.isInteger(gb) ? gb.toFixed(0) : gb.toFixed(2)} GB`
}
export default async function AdminStoragePage() {
  await requireAdmin()

  const [
    storageAgg,
    totalFiles,
    topUsers,
    usersForQuota,
  ] = await Promise.all([
    prisma.user.aggregate({
      _sum: { storageUsed: true },
    }),

    prisma.file.count({
      where: { status: 'ACTIVE', uploadCompletedAt: { not: null } },
    }),

    prisma.user.findMany({
      where: { storageUsed: { gt: BigInt(0) } },
      orderBy: { storageUsed: 'desc' },
      take: 10,
      select: {
        id: true,
        name: true,
        email: true,
        storageUsed: true,
        storageQuota: true,
      },
    }),

    prisma.user.findMany({
      select: {
        storageUsed: true,
        storageQuota: true,
      },
    }),
  ])

  const totalStorageUsed = storageAgg._sum.storageUsed ?? BigInt(0)

  const nearQuotaCount = usersForQuota.filter(user => {
    const quota = Number(user.storageQuota)
    const used = Number(user.storageUsed)

    return quota > 0 && used / quota >= 0.9
  }).length

  const summary = [
    {
      label: 'Total Storage Used',
      value: formatBytes(totalStorageUsed),
      icon: HardDrive,
      color: 'text-orange-500',
    },
    {
      label: 'Total Active Files',
      value: totalFiles.toLocaleString(),
      icon: TrendingUp,
      color: 'text-blue-500',
    },
    {
      label: 'Near Quota (90%+)',
      value: String(nearQuotaCount),
      icon: AlertTriangle,
      color: 'text-red-500',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <HardDrive className="h-6 w-6 text-orange-500" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              <TranslatedText text="Storage Management" />
            </h1>
            <p className="text-sm text-muted">
              <TranslatedText text="Actual storage usage across your users" />
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summary.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <Icon className={`h-6 w-6 ${color} mb-2`} />
            <p className="text-2xl font-bold text-slate-900 dark:text-white">
              {label === 'Near Quota (90%+)' ? <>{value} <TranslatedText text="users" /></> : value}
            </p>
            <p className="text-sm text-muted"><TranslatedText text={label} /></p>
          </div>
        ))}
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-bold text-slate-900 dark:text-white">
            <TranslatedText text="Top Storage Users" />
          </h2>
          <p className="text-xs text-muted mt-1">
            <TranslatedText text="Ranked by actual storage usage" />
          </p>
        </div>

        {topUsers.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            <TranslatedText text="No storage usage recorded yet." />
          </p>
        ) : (
          <div className="space-y-5">
            {topUsers.map(user => {
              const used = Number(user.storageUsed)
              const quota = Number(user.storageQuota)
              const pct = quota > 0
                ? Math.round((used / quota) * 100)
                : 0

              const barWidth = Math.min(pct, 100)

              const initials = (user.name || user.email)
                .split(/[\s@]+/)
                .filter(Boolean)
                .slice(0, 2)
                .map(part => part[0].toUpperCase())
                .join('')

              const color =
                pct >= 90
                  ? 'text-red-500'
                  : pct >= 70
                    ? 'text-yellow-500'
                    : 'text-green-500'

              const barColor =
                pct >= 90
                  ? 'bg-red-500'
                  : pct >= 70
                    ? 'bg-yellow-400'
                    : 'bg-green-400'

              return (
                <div key={user.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {initials || 'U'}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                          {user.name || <TranslatedText text="Unnamed user" />}
                        </p>
                        <p className="text-xs text-muted truncate">
                          {user.email}
                        </p>
                      </div>

                      <span className={`text-xs font-semibold whitespace-nowrap ${color}`}>
                        {pct}%
                      </span>
                    </div>

                    <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <p className="text-xs text-muted mt-1">
                      {formatBytes(used)} of {formatQuota(user.storageQuota)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
