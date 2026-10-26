import type { Metadata } from 'next'
import { Archive, Download } from 'lucide-react'

export const metadata: Metadata = { title: 'Archives' }

const archives = [
  { name: 'Family_Photos_2024.zip', size: '245 MB', date: '2 hours ago', files: 142 },
  { name: 'Documents_Backup.tar.gz', size: '89 MB', date: '1 week ago', files: 67 },
  { name: 'Videos_2023.zip', size: '1.8 GB', date: '2 months ago', files: 12 },
]

export default function ArchivesPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Archive className="h-6 w-6 text-yellow-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Archives</h1>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {archives.map(({ name, size, date, files }) => (
          <div key={name} className="card-hover">
            <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-2xl flex items-center justify-center mb-3">
              <Archive className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <p className="font-medium text-slate-800 dark:text-slate-200 text-sm truncate">{name}</p>
            <p className="text-xs text-muted mt-1">{files} files · {size}</p>
            <p className="text-xs text-slate-400">{date}</p>
            <button className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline">
              <Download className="h-3.5 w-3.5" />Download
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
