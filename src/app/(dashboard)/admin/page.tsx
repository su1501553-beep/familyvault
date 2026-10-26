import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Users, FileText, HardDrive, AlertTriangle, TrendingUp,
  Shield, Settings, MessageSquare, CheckCircle, XCircle,
  Activity, Database
} from 'lucide-react'

export const metadata: Metadata = { title: 'Admin Dashboard' }

const stats = [
  { label: 'Total Users', value: '1,248', icon: Users, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400', change: '+24 this week' },
  { label: 'Active Users', value: '1,156', icon: CheckCircle, color: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400', change: '93% active' },
  { label: 'Total Files', value: '48,291', icon: FileText, color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400', change: '+312 today' },
  { label: 'Storage Used', value: '2.4 TB', icon: HardDrive, color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400', change: '64% capacity' },
  { label: 'Suspended', value: '12', icon: XCircle, color: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400', change: '1% of users' },
  { label: 'Open Inquiries', value: '7', icon: MessageSquare, color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400', change: '3 urgent' },
]

const recentUsers = [
  { name: 'Alice Brown', email: 'alice@example.com', joined: '2 hours ago', verified: true, active: true },
  { name: 'Bob Davis', email: 'bob@example.com', joined: '5 hours ago', verified: false, active: true },
  { name: 'Carol Evans', email: 'carol@example.com', joined: '1 day ago', verified: true, active: true },
  { name: 'David Foster', email: 'david@example.com', joined: '2 days ago', verified: true, active: false },
  { name: 'Emma Green', email: 'emma@example.com', joined: '3 days ago', verified: false, active: true },
]

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-muted text-sm">Platform overview and management</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg text-xs font-medium">
            <Activity className="h-3.5 w-3.5" />
            System Online
          </div>
          <Link href="/admin/settings" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map(({ label, value, icon: Icon, color, change }) => (
          <div key={label} className="card">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${color}`}>
              <Icon className="h-4.5 w-4.5" />
            </div>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{value}</p>
            <p className="text-xs text-muted">{label}</p>
            <p className="text-xs text-slate-400 mt-0.5">{change}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Registrations</h2>
            <Link href="/admin/users" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">View all</Link>
          </div>
          <div className="space-y-2">
            {recentUsers.map(({ name, email, joined, verified, active }) => (
              <div key={email} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{name}</p>
                  <p className="text-xs text-muted truncate">{email} · {joined}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className={`w-2 h-2 rounded-full ${active ? 'bg-green-500' : 'bg-red-400'}`} />
                  <span className={`text-xs ${verified ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
                    {verified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card space-y-4">
          <h2 className="font-bold text-slate-900 dark:text-white">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Manage Users', href: '/admin/users', icon: Users, color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
              { label: 'Support Tickets', href: '/admin/support', icon: MessageSquare, color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400' },
              { label: 'Storage Stats', href: '/admin/storage', icon: HardDrive, color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400' },
              { label: 'Audit Logs', href: '/admin/audit', icon: Shield, color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400' },
              { label: 'System Health', href: '/admin/health', icon: Activity, color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' },
              { label: 'Site Settings', href: '/admin/settings', icon: Settings, color: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400' },
            ].map(({ label, href, icon: Icon, color }) => (
              <Link key={href} href={href} className="flex items-center gap-2.5 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 border border-slate-100 dark:border-slate-700 transition-colors">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
              </Link>
            ))}
          </div>

          {/* System Status */}
          <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">System Status</p>
            {[
              { label: 'Database', status: 'Connected', ok: true },
              { label: 'Storage', status: 'Configure in .env', ok: false },
              { label: 'Email', status: 'Configure in .env', ok: false },
            ].map(({ label, status, ok }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-xs text-muted">{label}</span>
                <span className={`text-xs font-medium ${ok ? 'text-green-500' : 'text-yellow-500'}`}>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
