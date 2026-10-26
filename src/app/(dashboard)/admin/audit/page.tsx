import type { Metadata } from 'next'
import { Shield, Clock } from 'lucide-react'

export const metadata: Metadata = { title: 'Audit Logs' }

const logs = [
  { action: 'UPDATE_USER', entity: 'User', detail: 'Suspended user bob@example.com', admin: 'admin@familyvault.app', time: '10 minutes ago' },
  { action: 'CHANGE_QUOTA', entity: 'User', detail: 'Changed quota for carol@example.com to 50 GB', admin: 'admin@familyvault.app', time: '2 hours ago' },
  { action: 'CLOSE_TICKET', entity: 'ContactInquiry', detail: 'Closed support ticket #3', admin: 'admin@familyvault.app', time: '1 day ago' },
  { action: 'ASSIGN_ROLE', entity: 'User', detail: 'Promoted carol@example.com to ADMIN', admin: 'admin@familyvault.app', time: '3 days ago' },
]

const actionColors: Record<string, string> = {
  UPDATE_USER: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  CHANGE_QUOTA: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  CLOSE_TICKET: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
  ASSIGN_ROLE: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
}

export default function AuditLogsPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Shield className="h-6 w-6 text-purple-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Logs</h1>
      </div>
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
            <tr>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Action</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden md:table-cell">Detail</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden lg:table-cell">Admin</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {logs.map(({ action, detail, admin, time }, i) => (
              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                <td className="p-4"><span className={`badge text-xs ${actionColors[action] ?? 'bg-slate-100 text-slate-600'}`}>{action.replace('_', ' ')}</span></td>
                <td className="p-4 text-slate-700 dark:text-slate-300 text-xs hidden md:table-cell">{detail}</td>
                <td className="p-4 text-muted text-xs hidden lg:table-cell">{admin}</td>
                <td className="p-4"><div className="flex items-center gap-1.5 text-muted text-xs"><Clock className="h-3.5 w-3.5" />{time}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
