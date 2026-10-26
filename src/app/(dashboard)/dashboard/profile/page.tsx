'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { User, HardDrive, CheckCircle, Loader2, AlertCircle, Lock } from 'lucide-react'
import { cn } from '../../../../lib/utils'

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  username: z.string().max(50).optional(),
})
type ProfileForm = z.infer<typeof profileSchema>
type Profile = {
  name: string
  email: string
  username: string | null
  role: string
  emailVerified: string | null
  storageQuota: string
  storageUsed: string
}

function formatBytes(bytes: string) {
  const value = Number(bytes)
  if (!value) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
  return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`
}

export default function ProfilePage() {
  const [tab, setTab] = useState<'profile' | 'storage'>('profile')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', username: '' },
  })

  const loadProfile = useCallback(async () => {
    setError('')
    try {
      const response = await fetch('/api/profile')
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to load your profile.')
      setProfile(result.user)
      reset({ name: result.user.name, username: result.user.username ?? '' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your profile.')
    } finally {
      setLoading(false)
    }
  }, [reset])

  useEffect(() => { void loadProfile() }, [loadProfile])

  const saveProfile = async (data: ProfileForm) => {
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: data.name, username: data.username?.trim() || undefined }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to save your profile.')
      setProfile(result.user)
      reset({ name: result.user.name, username: result.user.username ?? '' })
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your profile.')
    } finally {
      setSaving(false)
    }
  }

  const storageUsed = Number(profile?.storageUsed ?? 0)
  const storageQuota = Number(profile?.storageQuota ?? 0)
  const storagePercent = storageQuota ? Math.min(100, Math.round(storageUsed / storageQuota * 100)) : 0

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile & Settings</h1>

      {error && (
        <div role="alert" className="card flex items-start gap-2 border-red-200 dark:border-red-800">
          <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
          <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
        </div>
      )}

      <div className="card flex items-center gap-4">
        <div className="w-16 h-16 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
          {profile?.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase() || <User className="h-7 w-7" />}
        </div>
        <div>
          <p className="font-bold text-slate-900 dark:text-white">{profile?.name ?? (loading ? 'Loading profile…' : '')}</p>
          <p className="text-sm text-muted">{profile?.email}</p>
          {profile && <p className="text-xs text-muted mt-1">{profile.role.replace('_', ' ')}</p>}
          {profile?.emailVerified && (
            <div className="flex items-center gap-1.5 mt-1">
              <CheckCircle className="h-3.5 w-3.5 text-green-500" />
              <span className="text-xs text-green-600 dark:text-green-400">Email verified</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
        {[
          { id: 'profile', label: 'Profile' },
          { id: 'storage', label: 'Storage' },
        ].map(item => (
          <button key={item.id} onClick={() => setTab(item.id === 'profile' ? 'profile' : 'storage')}
            className={cn('px-4 py-2 rounded-lg text-sm font-medium transition-colors', tab === item.id ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-muted hover:text-slate-700 dark:hover:text-slate-300')}>
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="card space-y-5">
          <h2 className="font-bold text-slate-900 dark:text-white">Edit Profile</h2>
          <form onSubmit={handleSubmit(saveProfile)} className="space-y-4">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
              <input id="profile-name" {...register('name')} disabled={loading} className={cn('input-field', errors.name && 'border-red-400')} />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label htmlFor="profile-username" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Username</label>
              <input id="profile-username" {...register('username')} disabled={loading} className={cn('input-field', errors.username && 'border-red-400')} />
              {errors.username && <p className="text-xs text-red-500 mt-1">{errors.username.message}</p>}
            </div>
            <div>
              <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
              <input id="profile-email" value={profile?.email ?? ''} disabled className="input-field opacity-60 cursor-not-allowed" />
              <p className="text-xs text-muted mt-1">Email cannot be changed here.</p>
            </div>
            <button type="submit" disabled={saving || loading} className="btn-primary text-sm py-2">
              {saving ? <><Loader2 className="h-4 w-4 animate-spin" />Saving…</> : saved ? <><CheckCircle className="h-4 w-4" />Saved</> : 'Save Changes'}
            </button>
          </form>
          <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
            <Link href="/forgot-password" className="inline-flex items-center gap-2 text-sm text-primary-600 dark:text-primary-400 hover:underline">
              <Lock className="h-4 w-4" />Reset your password
            </Link>
          </div>
        </div>
      )}

      {tab === 'storage' && (
        <div className="card space-y-4">
          <h2 className="font-bold text-slate-900 dark:text-white">Storage Usage</h2>
          {loading ? <p className="text-sm text-muted">Loading storage information…</p> : (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Used: {formatBytes(String(storageUsed))}</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{formatBytes(String(storageQuota))} total</span>
              </div>
              <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full" style={{ width: `${storagePercent}%` }} />
              </div>
              <p className="text-xs text-muted">{storagePercent}% used · {formatBytes(String(Math.max(storageQuota - storageUsed, 0)))} available</p>
              <div className="flex items-center gap-2 text-sm text-muted">
                <HardDrive className="h-4 w-4" />
                Storage totals update when file uploads complete.
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
