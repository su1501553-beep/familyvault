'use client'

import { useState } from 'react'
import { Music, Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react'

const tracks = [
  { name: 'Family_Song.mp3', artist: 'Family Collection', duration: '3:24', size: '8.4 MB' },
  { name: 'Christmas_Memories.mp3', artist: 'Holiday Playlist', duration: '4:12', size: '10.1 MB' },
  { name: 'Summer_2023.mp3', artist: 'Memories', duration: '2:58', size: '7.2 MB' },
  { name: 'Birthday_Song.wav', artist: 'Celebrations', duration: '1:45', size: '15.3 MB' },
]

export default function MusicPage() {
  const [playing, setPlaying] = useState<string | null>(null)
  const [current, setCurrent] = useState(0)

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Music className="h-6 w-6 text-orange-500" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Music & Audio</h1>
      </div>

      {/* Player */}
      <div className="card bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-orange-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Music className="h-7 w-7 text-orange-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate">{tracks[current].name}</p>
            <p className="text-sm text-slate-400">{tracks[current].artist}</p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden cursor-pointer">
            <div className="h-full w-1/3 bg-orange-400 rounded-full" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">1:08</span>
            <div className="flex items-center gap-4">
              <button onClick={() => setCurrent(c => Math.max(0, c - 1))} className="text-slate-400 hover:text-white transition-colors"><SkipBack className="h-5 w-5" /></button>
              <button onClick={() => setPlaying(p => p ? null : tracks[current].name)}
                className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center hover:bg-orange-400 transition-colors">
                {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-white" />}
              </button>
              <button onClick={() => setCurrent(c => Math.min(tracks.length - 1, c + 1))} className="text-slate-400 hover:text-white transition-colors"><SkipForward className="h-5 w-5" /></button>
            </div>
            <div className="flex items-center gap-1.5">
              <Volume2 className="h-4 w-4 text-slate-400" />
              <div className="w-16 h-1 bg-slate-700 rounded-full"><div className="h-full w-3/4 bg-slate-400 rounded-full" /></div>
            </div>
          </div>
        </div>
      </div>

      {/* Track list */}
      <div className="card space-y-1 p-3">
        {tracks.map(({ name, artist, duration, size }, i) => (
          <button key={name} onClick={() => { setCurrent(i); setPlaying(name) }}
            className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${i === current ? 'bg-orange-50 dark:bg-orange-900/20' : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${i === current ? 'bg-orange-500' : 'bg-slate-100 dark:bg-slate-700'}`}>
              {i === current && playing ? <Pause className="h-4 w-4 text-white" /> : <Play className={`h-4 w-4 ${i === current ? 'text-white' : 'text-slate-500'}`} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium truncate ${i === current ? 'text-orange-600 dark:text-orange-400' : 'text-slate-800 dark:text-slate-200'}`}>{name}</p>
              <p className="text-xs text-muted">{artist}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-muted">{duration}</p>
              <p className="text-xs text-slate-400">{size}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
