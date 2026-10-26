import type { Metadata } from 'next'
import { Clock, Download, Star } from 'lucide-react'

export const metadata: Metadata = { title: 'Recent Files' }

const files = [
  { name: 'Family_Photos_2024.zip', size: '245 MB', date: '2 hours ago', icon: '📦', type: 'archive' },
  { name: 'Vacation_Video.mp4', size: '1.2 GB', date: '1 day ago', icon: '🎬', type: 'video' },
  { name: 'Birth_Certificate.pdf', size: '2.1 MB', date: '3 days ago', icon: '📄', type: 'pdf' },
  { name: 'Family_Song.mp3', size: '8.4 MB', date: '5 days ago', icon: '🎵', type: 'audio' },
  { name: 'Christmas_2023.jpg', size: '4.2 MB', date: '1 week ago', icon: '📸', type: 'image' },
  { name: 'Budget_2024.xlsx', size: '120 KB', date: '2 weeks ago', icon: '📊', type: 'spreadsheet' },
]

export default function RecentPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Clock className="h-6 w-6 text-primary-600 dark:text-primary-400" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Recent Files</h1>
      </div>
      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
            <tr>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Name</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden sm:table-cell">Type</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden md:table-cell">Size</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Accessed</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {files.map(({ name, size, date, icon, type }) => (
              <tr key={name} className="group hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{icon}</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{name}</span>
                  </div>
                </td>
                <td className="p-4 hidden sm:table-cell">
                  <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs capitalize">{type}</span>
                </td>
                <td className="p-4 text-muted hidden md:table-cell">{size}</td>
                <td className="p-4 text-muted">{date}</td>
                <td className="p-4">
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-400 hover:text-slate-600" title="Download"><Download className="h-3.5 w-3.5" /></button>
                    <button className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-400 hover:text-yellow-500" title="Favorite"><Star className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
