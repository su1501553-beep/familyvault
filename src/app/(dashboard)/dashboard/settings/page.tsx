'use client'

import { useState } from 'react'
import { Settings, Bell, Moon, Sun, Monitor, Shield, Trash2, Check } from 'lucide-react'
import { useTheme } from 'next-themes'
import { cn } from '../../../../lib/utils'

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const [notifications, setNotifications] = useState({ uploads: true, family: true, storage: true, security: true })
  const [saved, setSaved] = useState(false)

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2000) }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Settings className="h-6 w-6 text-primary-600 dark:text-primary-400" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
      </div>

      {/* Theme */}
      <div className="card space-y-4">
        <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Moon className="h-4 w-4" /> Appearance
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {[{ value: 'light', label: 'Light', icon: Sun }, { value: 'dark', label: 'Dark', icon: Moon }, { value: 'system', label: 'System', icon: Monitor }].map(({ value, label, icon: Icon }) => (
            <button key={value} onClick={() => setTheme(value)}
              className={cn('flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-colors', theme === value ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-slate-200 dark:border-slate-600 hover:border-slate-300')}>
              <Icon className={cn('h-5 w-5', theme === value ? 'text-primary-600 dark:text-primary-400' : 'text-slate-500')} />
              <span className={cn('text-sm font-medium', theme === value ? 'text-primary-600 dark:text-primary-400' : 'text-slate-600 dark:text-slate-400')}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Notifications */}
      <div className="card space-y-4">
        <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Bell className="h-4 w-4" /> Notifications
        </h2>
        <div className="space-y-3">
          {[
            { key: 'uploads', label: 'Upload completions', desc: 'Notify when files finish uploading' },
            { key: 'family', label: 'Family invitations', desc: 'Notify for family group activity' },
            { key: 'storage', label: 'Storage warnings', desc: 'Notify when storage is nearly full' },
            { key: 'security', label: 'Security alerts', desc: 'Notify for password changes and logins' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{label}</p>
                <p className="text-xs text-muted">{desc}</p>
              </div>
              <button
                onClick={() => setNotifications(n => ({ ...n, [key]: !n[key as keyof typeof n] }))}
                className={cn('relative w-11 h-6 rounded-full transition-colors', notifications[key as keyof typeof notifications] ? 'bg-primary-600' : 'bg-slate-200 dark:bg-slate-700')}
                role="switch" aria-checked={notifications[key as keyof typeof notifications]}>
                <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform', notifications[key as keyof typeof notifications] ? 'translate-x-6' : 'translate-x-1')} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Privacy */}
      <div className="card space-y-3">
        <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="h-4 w-4" /> Privacy & Security
        </h2>
        <p className="text-sm text-muted">Manage your account security settings from the Profile page.</p>
        <a href="/dashboard/profile" className="text-sm text-primary-600 dark:text-primary-400 hover:underline">Go to Profile →</a>
      </div>

      {/* Danger Zone */}
      <div className="card border-red-200 dark:border-red-800 space-y-3">
        <h2 className="font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
          <Trash2 className="h-4 w-4" /> Danger Zone
        </h2>
        <p className="text-sm text-muted">Permanently delete your account and all associated files. This cannot be undone.</p>
        <button className="inline-flex items-center gap-2 px-4 py-2 border-2 border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 rounded-xl text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
          <Trash2 className="h-4 w-4" />Request Account Deletion
        </button>
      </div>

      <button onClick={save} className="btn-primary">
        {saved ? <><Check className="h-4 w-4" />Saved!</> : 'Save Settings'}
      </button>
    </div>
  )
}
