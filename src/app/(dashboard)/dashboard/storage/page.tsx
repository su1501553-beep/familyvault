import type { Metadata } from 'next'
import { HardDrive, AlertTriangle, Trash2 } from 'lucide-react'

export const metadata: Metadata = { title: 'Storage' }

const breakdown = [
  { label: 'Images', used: 1.5, color: 'bg-pink-400', textColor: 'text-pink-500' },
  { label: 'Videos', used: 1.1, color: 'bg-purple-400', textColor: 'text-purple-500' },
  { label: 'Documents', used: 0.5, color: 'bg-blue-400', textColor: 'text-blue-500' },
  { label: 'Music', used: 0.2, color: 'bg-orange-400', textColor: 'text-orange-500' },
  { label: 'Archives', used: 0.1, color: 'bg-yellow-400', textColor: 'text-yellow-500' },
]
const total = 15
const used = breakdown.reduce((a, b) => a + b.used, 0)
const pct = Math.round((used / total) * 100)

export default function StoragePage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Storage</h1>

      <div className="card space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center">
            <HardDrive className="h-8 w-8 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">{used.toFixed(1)} GB <span className="text-lg text-muted font-normal">of {total} GB</span></p>
            <p className="text-muted text-sm">{pct}% used · {(total - used).toFixed(1)} GB available</p>
          </div>
        </div>
        <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden flex">
          {breakdown.map(({ label, used: u, color }) => (
            <div key={label} className={`h-full ${color} transition-all`} style={{ width: `${(u / total) * 100}%` }} title={label} />
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {breakdown.map(({ label, used: u, color, textColor }) => (
            <div key={label} className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
              <div className={`w-3 h-3 rounded-full ${color}`} />
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</p>
                <p className={`text-xs font-semibold ${textColor}`}>{u.toFixed(1)} GB</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {pct > 80 && (
        <div className="card bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-yellow-800 dark:text-yellow-300 text-sm">Storage almost full</p>
            <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-0.5">You are using {pct}% of your quota. Delete or move files to free up space.</p>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="font-bold text-slate-900 dark:text-white mb-4">Free Up Space</h2>
        <div className="space-y-3">
          {[
            { label: 'Empty Trash', desc: 'Permanently delete trashed files', icon: Trash2, action: 'Empty Trash' },
          ].map(({ label, desc, icon: Icon, action }) => (
            <div key={label} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
              <div className="flex items-center gap-3">
                <Icon className="h-4 w-4 text-slate-500" />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{label}</p>
                  <p className="text-xs text-muted">{desc}</p>
                </div>
              </div>
              <button className="text-xs text-red-500 hover:underline font-medium">{action}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
