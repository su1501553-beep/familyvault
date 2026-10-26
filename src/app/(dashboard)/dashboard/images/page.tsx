import type { Metadata } from 'next'
import { Image as ImageIcon, Download, ZoomIn } from 'lucide-react'

export const metadata: Metadata = { title: 'Images' }

const images = [
  { name: 'Christmas_2023.jpg', size: '4.2 MB', date: '1 week ago' },
  { name: 'Birthday_Party.png', size: '2.8 MB', date: '2 weeks ago' },
  { name: 'Family_Reunion.jpg', size: '6.1 MB', date: '1 month ago' },
  { name: 'Summer_Trip.jpg', size: '3.4 MB', date: '2 months ago' },
  { name: 'Graduation.png', size: '5.2 MB', date: '3 months ago' },
  { name: 'New_Year.jpg', size: '2.1 MB', date: '4 months ago' },
]

export default function ImagesPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <ImageIcon className="h-6 w-6 text-pink-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Images</h1>
        <span className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs">{images.length} files</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {images.map(({ name, size, date }) => (
          <div key={name} className="group relative bg-slate-100 dark:bg-slate-700 rounded-2xl overflow-hidden aspect-square cursor-pointer">
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="h-10 w-10 text-slate-300 dark:text-slate-500" />
            </div>
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
              <button className="p-2 bg-white/20 rounded-full text-white hover:bg-white/30" title="Preview"><ZoomIn className="h-4 w-4" /></button>
              <button className="p-2 bg-white/20 rounded-full text-white hover:bg-white/30" title="Download"><Download className="h-4 w-4" /></button>
            </div>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <p className="text-white text-xs font-medium truncate">{name}</p>
              <p className="text-white/70 text-xs">{size}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
