import type { Metadata } from 'next'
import { Video, Play, Download } from 'lucide-react'

export const metadata: Metadata = { title: 'Videos' }

const videos = [
  { name: 'Vacation_Video.mp4', size: '1.2 GB', duration: '12:34', date: '1 day ago' },
  { name: 'Baby_First_Steps.mp4', size: '340 MB', duration: '3:21', date: '3 weeks ago' },
  { name: 'Family_Reunion_2023.mp4', size: '2.1 GB', duration: '28:45', date: '2 months ago' },
]

export default function VideosPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Video className="h-6 w-6 text-purple-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Videos</h1>
        <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">{videos.length} files</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {videos.map(({ name, size, duration, date }) => (
          <div key={name} className="card-hover group cursor-pointer">
            <div className="relative bg-slate-900 dark:bg-slate-950 rounded-xl overflow-hidden aspect-video mb-3 flex items-center justify-center">
              <Video className="h-8 w-8 text-slate-600" />
              <button className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                  <Play className="h-6 w-6 text-white fill-white" />
                </div>
              </button>
              <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded">{duration}</span>
            </div>
            <p className="font-medium text-slate-800 dark:text-slate-200 text-sm truncate">{name}</p>
            <div className="flex items-center justify-between mt-1">
              <p className="text-xs text-muted">{size} · {date}</p>
              <button className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-700" title="Download"><Download className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
