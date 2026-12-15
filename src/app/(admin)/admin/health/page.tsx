
'use client'
import { useLanguage } from '@/components/providers/LanguageProvider'
import { useCallback, useEffect, useState } from 'react'
import { Activity, Database, Server, RefreshCw } from 'lucide-react'

type HealthData = {
  status: string
  database: string
  application: string
  environment: string
  uptimeSeconds: number
  checkedAt: string
}

export default function SystemHealthPage() {
  const { translate, language } = useLanguage()
  
  const [health, setHealth] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const checkHealth = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/health', { cache: 'no-store' })
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Health check failed')
      setHealth(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check system health')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    checkHealth()
  }, [checkHealth])

  const uptime = health
    ? `${Math.floor(health.uptimeSeconds / 3600)}h ${Math.floor((health.uptimeSeconds % 3600) / 60)}m`
    : '—'

  const items = [
    { label: 'Application', value: health?.application, icon: Server },
    { label: 'Database', value: health?.database, icon: Database },
    { label: 'Overall status', value: health?.status, icon: Activity },
  ]

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{translate('System Health')}</h1>
          <p className="text-sm text-slate-500">{translate('Monitor FamilyVault services.')}</p>
        </div>
        <button onClick={checkHealth} disabled={loading} className="btn-primary flex items-center gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {translate('Refresh')}
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{translate(error)}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(item => {
          const Icon = item.icon
          return (
            <section key={item.label} className="card space-y-3">
              <Icon className="h-6 w-6 text-primary-600" />
              <p className="text-sm text-slate-500">{translate(item.label)}</p>
              <p className="text-xl font-semibold">
               {loading
  ? translate('Checking...')
  : item.value ?? translate('Unavailable')}
              </p>
            </section>
          )
        })}
      </div>

      <section className="card space-y-3">
        <h2 className="font-semibold">{translate('System Information')}</h2>
        <p>{translate('Environment')}: {health?.environment ?? '—'}</p>
        <p>{translate('Server uptime')}: {uptime}</p>
        <p>
          {translate('Last checked')}:{' '}
          {health?.checkedAt ? new Date(health.checkedAt).toLocaleString(
  language === 'am' ? 'am-ET' : 'en-US'
) : '—'}
        </p>
      </section>
    </div>
  )
}
