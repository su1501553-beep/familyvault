import type { Metadata } from 'next'
import { HardDrive, TrendingUp, AlertTriangle } from 'lucide-react'

export const metadata: Metadata = { title: 'Storage Management' }

const topUsers = [
  { name: 'Alice Brown', email: 'alice@example.com', used: '8.3 GB', quota: '15 GB', pct: 55 },
  { name: 'Bob Davis', email: 'bob@example.com', used: '13.1 GB', quota: '15 GB', pct: 87 },
  { name: 'Carol Evans', email: 'carol@example.com', used: '2.1 GB', quota: '50 GB', pct: 4 },
  { name: 'David Foster', email: 'david@example.com', used: '14.8 GB', quota: '15 GB', pct: 99 },
]

export default function AdminStoragePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <HardDrive className="h-6 w-6 text-orange-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Storage Management</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Storage Used', value: '2.4 TB', icon: HardDrive, color: 'text-orange-500' },
          { label: 'Total Files', value: '48,291', icon: TrendingUp, color: 'text-blue-500' },
          { label: 'Near Quota (>90%)', value: '3 users', icon: AlertTriangle, color: 'text-red-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <Icon className={`h-6 w-6 ${color} mb-2`} />
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
            <p className="text-sm text-muted">{label}</p>
          </div>
        ))}
      </div>

      <div className="card space-y-4">
        <h2 className="font-bold text-slate-900 dark:text-white">Top Storage Users</h2>
        <div className="space-y-3">
          {topUsers.map(({ name, email, used, quota, pct }) => (
            <div key={email} className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {name.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{name}</p>
                  <span className={`text-xs font-semibold ${pct > 90 ? 'text-red-500' : pct > 70 ? 'text-yellow-500' : 'text-green-500'}`}>{pct}%</span>
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-yellow-400' : 'bg-green-400'}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-muted mt-0.5">{used} of {quota}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
