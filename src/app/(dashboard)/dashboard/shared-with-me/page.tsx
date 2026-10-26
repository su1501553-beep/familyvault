import type { Metadata } from 'next'
import { Share2, User, Download } from 'lucide-react'

export const metadata: Metadata = { title: 'Shared with Me' }

const shared = [
  { name: 'Family_Reunion_Photos', sharedBy: 'Sarah Johnson', permission: 'VIEW', type: 'folder', date: '2 days ago', icon: '📁' },
  { name: 'Holiday_Video.mp4', sharedBy: 'Mike Johnson', permission: 'VIEW', type: 'video', date: '1 week ago', icon: '🎬' },
]

export default function SharedWithMePage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Share2 className="h-6 w-6 text-green-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Shared with Me</h1>
      </div>
      {shared.length === 0 ? (
        <div className="card text-center py-16">
          <Share2 className="h-12 w-12 text-slate-200 dark:text-slate-600 mx-auto mb-3" />
          <p className="font-medium text-slate-700 dark:text-slate-300">Nothing shared with you yet</p>
          <p className="text-sm text-muted mt-1">When family members share files with you, they'll appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {shared.map(({ name, sharedBy, permission, type, date, icon }) => (
            <div key={name} className="card flex items-center gap-4">
              <span className="text-3xl">{icon}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 dark:text-slate-200">{name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  <p className="text-xs text-muted">Shared by {sharedBy} · {date}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="badge bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs">{permission}</span>
                <button className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-700"><Download className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
