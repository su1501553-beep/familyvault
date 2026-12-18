
'use client'

import { useEffect, useState } from 'react'
import { Save, Loader2, Settings } from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'
import LanguageSelector from '@/components/providers/LanguageSelector'

type SettingsData = {
  maintenanceMode: boolean
  maxFileSizeBytes: string
  defaultQuotaBytes: string
  allowedMimeTypes: string[]
}

const fileTypeGroups = {
  Images: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
  ],
  Documents: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/rtf',
  ],
  Spreadsheets: [
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
  ],
  Presentations: [
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ],
  Videos: [
    'video/mp4',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-matroska',
    'video/webm',
  ],
  Audio: [
    'audio/mpeg',
    'audio/wav',
    'audio/aac',
    'audio/mp4',
    'audio/ogg',
  ],
  Archives: [
    'application/zip',
    'application/vnd.rar',
    'application/x-7z-compressed',
    'application/x-tar',
    'application/gzip',
  ],
}

const defaultTypes = Object.values(fileTypeGroups).flat()

export default function AdminSettingsPage() {
  const { translate } = useLanguage()
  const [settings, setSettings] = useState<SettingsData>({
    maintenanceMode: false,
    maxFileSizeBytes: '524288000',
    defaultQuotaBytes: '15728640000',
    allowedMimeTypes: defaultTypes,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/admin/settings')
      .then(async res => {
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Unable to load settings')
        setSettings(data.settings)
      })
      .catch(error => setMessage(error.message))
      .finally(() => setLoading(false))
  }, [])

  async function saveSettings() {
    setSaving(true)
    setMessage('')

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unable to save settings')

      setSettings(data.settings)
      setMessage('Settings saved successfully.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="p-6">{translate('Loading settings...')}</p>

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Settings className="h-7 w-7" />
        <div>
          <h1 className="text-2xl font-bold">{translate('Admin Settings')}</h1>
          <p className="text-sm text-slate-500">{translate('Manage FamilyVault configuration.')}</p>
        </div>
      </div>

      <section className="card space-y-5">
        <h2 className="text-lg font-semibold">{translate('General Settings')}</h2>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <LanguageSelector />
        </div>

        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-medium">{translate('Maintenance Mode')}</span>
            <span className="text-sm text-slate-500">{translate('Enable or disable maintenance mode.')}</span>
          </span>
          <input
            type="checkbox"
            checked={settings.maintenanceMode}
            onChange={e => setSettings({ ...settings, maintenanceMode: e.target.checked })}
          />
        </label>

        <label className="block space-y-2">
          <span className="font-medium">{translate('Maximum file size (MB)')}</span>
          <input
            className="input-field w-full"
            type="number"
            min="1"
            max="10240"
            value={Number(settings.maxFileSizeBytes) / 1048576}
            onChange={e => setSettings({
              ...settings,
              maxFileSizeBytes: String(Math.round(Number(e.target.value) * 1048576)),
            })}
          />
        </label>

        <label className="block space-y-2">
          <span className="font-medium">{translate('Default storage quota (GB)')}</span>
          <input
            className="input-field w-full"
            type="number"
            min="0.01"
            max="1024"
            step="0.01"
            value={Number(settings.defaultQuotaBytes) / 1073741824}
            onChange={e => setSettings({
              ...settings,
              defaultQuotaBytes: String(Math.round(Number(e.target.value) * 1073741824)),
            })}
          />
        </label>

<div className="space-y-4">
  <div>
    <h3 className="font-medium">{translate('Allowed file types')}</h3>
    <p className="text-sm text-slate-500">
      {translate('Select the file formats users are allowed to upload.')}
    </p>
  </div>

  {Object.entries(fileTypeGroups).map(([category, types]) => (
    <div key={category} className="space-y-2">
      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
        {translate(category)}
      </h4>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {types.map(type => (
          <label key={type} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.allowedMimeTypes.includes(type)}
              onChange={e => {
                const updatedTypes = e.target.checked
                  ? [...settings.allowedMimeTypes, type]
                  : settings.allowedMimeTypes.filter(item => item !== type)

                setSettings({
                  ...settings,
                  allowedMimeTypes: updatedTypes,
                })
              }}
              className="mt-1"
            />
            <span className="break-all">{type}</span>
          </label>
        ))}
      </div>
    </div>
  ))}
</div>

        <button
          onClick={saveSettings}
          disabled={saving}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {translate(saving ? 'Saving...' : 'Save Settings')}
        </button>

      {message && <p role="status" className="text-sm">{translate(message)}</p>}
      </section>
    </div>
  )
}
