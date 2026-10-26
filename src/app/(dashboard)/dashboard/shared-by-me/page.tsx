import type { Metadata } from 'next'
import { Share2, X } from 'lucide-react'

export const metadata: Metadata = { title: 'Shared by Me' }

const shared = [
  { name: 'Vacation_Folder', sharedWith: 'Sarah Johnson', permission: 'VIEW', type: 'folder', date: '3 days ago', icon: '📁' },
  { name: 'Family_Budget.xlsx', sharedWith: 'Mike Johnson', permission: 'VIEW', type: 'document', date: '1 week ago', icon: '📊' },
]

export default function SharedByMePage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Share2 className="h-6 w-6 text-blue-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Shared by Me</h1>
      </div>
      {shared.length === 0 ? (
        <div className="card text-center py-16">
          <Share2 className="h-12 w-12 text-slate-200 dark:text-slate-600 mx-auto mb-3" />
          <p className="font-medium text-slate-700 dark:text-slate-300">You haven't shared anything yet</p>
          <p className="text-sm text-muted mt-1">Files and folders you share with family members will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {shared.map(({ name, sharedWith, permission, date, icon }) => (
            <div key={name} className="card flex items-center gap-4">
              <span className="text-3xl">{icon}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 dark:text-slate-200">{name}</p>
                <p className="text-xs text-muted mt-0.5">Shared with {sharedWith} · {date}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="badge bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs">{permission}</span>
                <button className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20" title="Revoke access"><X className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
