
'use client'

import { useLanguage } from '@/components/providers/LanguageProvider'
import TranslatedText from '@/components/providers/TranslatedText'
import { useCallback, useEffect, useState } from 'react'
import { Shield, Clock, Search, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { language } from 'googleapis/build/src/apis/language'

type AuditLog = {
  id: string
  action: string
  entity: string
  entityId: string | null
  ipAddress: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
  user: {
    name: string | null
    email: string
  } | null
}

type AuditResponse = {
  logs: AuditLog[]
  total: number
  page: number
  pages: number
  actions: string[]
}

const actionColors: Record<string, string> = {
  UPDATE_USER: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  CHANGE_QUOTA: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  CLOSE_TICKET: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
  ASSIGN_ROLE: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
  REPLY_SUPPORT_INQUIRY: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400',
  UPDATE_SUPPORT_INQUIRY: 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400',
}

function formatAction(action: string) {
  return action.replace(/_/g, ' ')
}

function formatDetail(log: AuditLog) {
  const metadata = log.metadata ?? {}
  const parts: string[] = []

  Object.entries(metadata).forEach(([key, value]) => {
    if (value === null || value === undefined) return

    const label = key.replace(/([A-Z])/g, ' $1').toLowerCase()
    const displayValue =
      typeof value === 'object' ? JSON.stringify(value) : String(value)

    parts.push(`${label}: ${displayValue}`)
  })

  const entity = log.entity || 'Record'
  const entityId = log.entityId ? ` #${log.entityId}` : ''

  if (parts.length > 0) {
   return `${entity}${entityId} · ${parts.join(' · ')}`
  }

  return `${entity}${entityId}`
}

function timeAgo(
  dateString: string,
  translate: (text: string) => string,
  language: string
) {
  const date = new Date(dateString)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)

  if (Number.isNaN(seconds)) return translate('Unknown time')
  if (seconds < 60) return translate('Just now')
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)} ${translate('minutes ago')}`
  }
  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)} ${translate('hours ago')}`
  }
  if (seconds < 604800) {
    return `${Math.floor(seconds / 86400)} ${translate('days ago')}`
  }

 return date.toLocaleString(language === 'am' ? 'am-ET' : 'en-US')
}

export default function AuditLogsPage() {
 const { translate, language } = useLanguage()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [actions, setActions] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [selectedAction, setSelectedAction] = useState('')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const params = new URLSearchParams({
        page: String(page),
      })

      if (search.trim()) params.set('search', search.trim())
      if (selectedAction) params.set('action', selectedAction)

      const response = await fetch(`/api/admin/audit?${params.toString()}`, {
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load audit logs')
      }

      const result = data as AuditResponse

      setLogs(result.logs ?? [])
      setActions(result.actions ?? [])
      setTotal(result.total ?? 0)
      setPages(result.pages ?? 1)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load audit logs'
      )
    } finally {
      setLoading(false)
    }
  }, [page, search, selectedAction])

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadLogs()
    }, 300)

    return () => clearTimeout(timeout)
  }, [loadLogs])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-purple-500" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              	<TranslatedText text="Audit Logs" />
            </h1>
            <p className="text-sm text-muted">
              <TranslatedText text="Real administrator activities recorded in FamilyVault" />
            </p>
          </div>
        </div>

        <button
          onClick={loadLogs}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
         <TranslatedText text="Refresh" />
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={event => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder={translate("Search actions, users, or records...")}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <select
          value={selectedAction}
          onChange={event => {
            setSelectedAction(event.target.value)
            setPage(1)
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
        >
          <option value="">
            <TranslatedText text="All actions" />
          </option>
     {actions.map(action => (
  <option key={action} value={action}>
    {translate(formatAction(action))}
  </option>
))}
        </select>
      </div>

      <div className="flex items-center justify-between text-sm text-muted">
        <span><TranslatedText text="Showing" /> {logs.length} <TranslatedText text="of" /> {total} <TranslatedText text="records" /></span>
        <span><TranslatedText text="Page" /> {page} <TranslatedText text="of" /> {pages}</span>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
              <tr>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider"><TranslatedText text="Action" /></th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider"><TranslatedText text="Detail" /></th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden lg:table-cell"><TranslatedText text="Admin" /></th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider"><TranslatedText text="IP Address" /></th>
                <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider"><TranslatedText text="Time" /></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-muted">
                   	<TranslatedText text="Loading audit records..." />
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-red-500">
                 {translate(error)}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-muted">
                   	<TranslatedText text="No audit records found." />
                  </td>
                </tr>
              ) : (
                logs.map(log => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                  >
                    <td className="p-4 whitespace-nowrap">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${actionColors[log.action] ?? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
  <TranslatedText text={formatAction(log.action)} />
</span>
                    </td>

                    <td className="p-4 text-slate-700 dark:text-slate-300 text-xs min-w-56">
                      <TranslatedText text={formatDetail(log)} />
                    </td>

               <td className="p-4 text-muted text-xs hidden lg:table-cell">
  <div>
    {log.user?.name || <TranslatedText text="Administrator" />}
  </div>
  <div>
    {log.user?.email || <TranslatedText text="Unknown admin" />}
  </div>
</td>
<td className="p-4 text-muted text-xs whitespace-nowrap">
  {log.ipAddress || <TranslatedText text="Not recorded" />}
</td>
                    <td className="p-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-muted text-xs">
                        <Clock className="h-3.5 w-3.5" />
                       <span title={new Date(log.createdAt).toLocaleString()}>
                    {timeAgo(log.createdAt, translate, language)}
                       </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 p-4">
          <span className="text-xs text-muted">
            <TranslatedText text="Showing" /> {logs.length} <TranslatedText text="of" /> {total} <TranslatedText text="records" />
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(current => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 disabled:opacity-40"
              aria-label={translate("Previous page")}  >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              onClick={() => setPage(current => Math.min(pages, current + 1))}
              disabled={page >= pages || loading}
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 disabled:opacity-40"
              aria-label={translate("Next page")}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
