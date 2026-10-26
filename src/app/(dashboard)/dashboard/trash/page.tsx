'use client'

import { useState } from 'react'
import { Trash2, RefreshCw, AlertTriangle, Clock } from 'lucide-react'

const trashedFiles = [
  { id: '1', name: 'Old_Report.pdf', size: '1.2 MB', deletedAt: '3 days ago', icon: '📄' },
  { id: '2', name: 'Duplicate_Photo.jpg', size: '3.4 MB', deletedAt: '1 week ago', icon: '📸' },
  { id: '3', name: 'Draft_Video.mp4', size: '245 MB', deletedAt: '2 weeks ago', icon: '🎬' },
]

export default function TrashPage() {
  const [files, setFiles] = useState(trashedFiles)
  const restore = (id: string) => setFiles(f => f.filter(x => x.id !== id))
  const deleteForever = (id: string) => { if (confirm('Permanently delete this file? This cannot be undone.')) setFiles(f => f.filter(x => x.id !== id)) }

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Trash</h1>
          <p className="text-muted text-sm">{files.length} items · Auto-deleted after 30 days</p>
        </div>
        {files.length > 0 && (
          <button onClick={() => { if (confirm('Permanently delete all trashed files?')) setFiles([]) }}
            className="inline-flex items-center gap-2 text-sm text-red-500 hover:underline">
            <Trash2 className="h-4 w-4" />
            Empty Trash
          </button>
        )}
      </div>

      <div className="card bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 flex items-start gap-3">
        <AlertTriangle className="h-4 w-4 text-yellow-500 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-yellow-700 dark:text-yellow-400">
          Files in Trash are automatically permanently deleted after 30 days. Restore files before they expire.
        </p>
      </div>

      {files.length === 0 ? (
        <div className="card text-center py-12">
          <Trash2 className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="font-medium text-slate-700 dark:text-slate-300">Trash is empty</p>
          <p className="text-sm text-muted mt-1">Deleted files will appear here</p>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
              <tr>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Name</th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden sm:table-cell">Size</th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Deleted</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {files.map(({ id, name, size, deletedAt, icon }) => (
                <tr key={id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{icon}</span>
                      <span className="font-medium text-slate-600 dark:text-slate-400">{name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-muted hidden sm:table-cell">{size}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-1.5 text-muted text-xs">
                      <Clock className="h-3.5 w-3.5" />
                      {deletedAt}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => restore(id)} className="inline-flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline">
                        <RefreshCw className="h-3.5 w-3.5" />Restore
                      </button>
                      <button onClick={() => deleteForever(id)} className="inline-flex items-center gap-1.5 text-xs text-red-500 hover:underline">
                        <Trash2 className="h-3.5 w-3.5" />Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
