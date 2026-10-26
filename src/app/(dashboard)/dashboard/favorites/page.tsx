import type { Metadata } from 'next'
import { Star, Download } from 'lucide-react'

export const metadata: Metadata = { title: 'Favorites' }

const files = [
  { name: 'Vacation_Video.mp4', size: '1.2 GB', date: '1 day ago', icon: '🎬' },
  { name: 'Family_Song.mp3', size: '8.4 MB', date: '5 days ago', icon: '🎵' },
  { name: 'Baby_First_Steps.mp4', size: '340 MB', date: '3 weeks ago', icon: '🎬' },
]

export default function FavoritesPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Star className="h-6 w-6 text-yellow-400 fill-yellow-400" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Favorites</h1>
      </div>
      {files.length === 0 ? (
        <div className="card text-center py-16">
          <Star className="h-12 w-12 text-slate-200 dark:text-slate-600 mx-auto mb-3" />
          <p className="font-medium text-slate-700 dark:text-slate-300">No favorites yet</p>
          <p className="text-sm text-muted mt-1">Star files to find them quickly here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map(({ name, size, date, icon }) => (
            <div key={name} className="card-hover group">
              <div className="flex items-start justify-between mb-3">
                <span className="text-3xl">{icon}</span>
                <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
              </div>
              <p className="font-medium text-slate-800 dark:text-slate-200 text-sm truncate">{name}</p>
              <p className="text-xs text-muted mt-0.5">{size} · {date}</p>
              <button className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline">
                <Download className="h-3.5 w-3.5" />Download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
