
'use client'

import { useEffect, useState } from 'react'
import { Save, Loader2, Settings } from 'lucide-react'

type SettingsData = {
  maintenanceMode: boolean
  maxFileSizeBytes: string
  defaultQuotaBytes: string
  allowedMimeTypes: string[]
}

const defaultTypes = ['image/jpeg', 'image/png', 'application/pdf']

export default function AdminSettingsPage() {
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

  if (loading) return <p className="p-6">Loading settings...</p>

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Settings className="h-7 w-7" />
        <div>
          <h1 className="text-2xl font-bold">Admin Settings</h1>
          <p className="text-sm text-slate-500">Manage FamilyVault configuration.</p>
        </div>
      </div>

      <section className="card space-y-5">
        <h2 className="text-lg font-semibold">General Settings</h2>

        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-medium">Maintenance Mode</span>
            <span className="text-sm text-slate-500">Enable or disable maintenance mode.</span>
          </span>
          <input
            type="checkbox"
            checked={settings.maintenanceMode}
            onChange={e => setSettings({ ...settings, maintenanceMode: e.target.checked })}
          />
        </label>

        <label className="block space-y-2">
          <span className="font-medium">Maximum file size (MB)</span>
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
          <span className="font-medium">Default storage quota (GB)</span>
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

        <div className="space-y-2">
          <span className="font-medium">Allowed file types</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              'image/jpeg',
              'image/png',
              'image/gif',
              'application/pdf',
              'video/mp4',
            ].map(type => (
              <label key={type} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.allowedMimeTypes.includes(type)}
                  onChange={e => {
                    const types = e.target.checked
                      ? [...settings.allowedMimeTypes, type]
                      : settings.allowedMimeTypes.filter(item => item !== type)
                    setSettings({ ...settings, allowedMimeTypes: types })
                  }}
                />
                {type}
              </label>
            ))}
          </div>
        </div>

        <button
          onClick={saveSettings}
          disabled={saving}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </button>

        {message && <p role="status" className="text-sm">{message}</p>}
      </section>
    </div>
  )
}
