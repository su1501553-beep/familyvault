
'use client'
import { useLanguage } from '@/components/providers/LanguageProvider'
import { useMemo, useState } from 'react'
import TranslatedText from '@/components/providers/TranslatedText'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Filter,
  Clock,
  User,
  Globe,
  FileText,
  RefreshCw,
  ClipboardList,
} from 'lucide-react'


interface AuditLogRecord {
  id: string
  userId: string | null
  action: string
  entity: string
  entityId: string | null
  metadata: unknown
  ipAddress: string | null
  createdAt: string
  user: {
    name: string
    email: string
  } | null
}

interface AuditLogsTableProps {
  logs: AuditLogRecord[]
}

const PAGE_SIZE = 10

function formatDate(value: string, language: string) {
  return new Intl.DateTimeFormat(language === 'am' ? 'am-ET' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function getActionColor(action: string) {
  const value = action.toLowerCase()

  if (value.includes('delete') || value.includes('remove')) {
    return 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
  }

  if (value.includes('create') || value.includes('add')) {
    return 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
  }

  if (value.includes('update') || value.includes('edit')) {
    return 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
  }

  return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
}

export default function AuditLogsTable({ logs }: AuditLogsTableProps) {
const { translate, language } = useLanguage()
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [page, setPage] = useState(1)

  const actions = useMemo(
    () => Array.from(new Set(logs.map((log) => log.action))).sort(),
    [logs]
  )

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase()

    return logs.filter((log) => {
      const matchesSearch =
        !query ||
        [
          log.action,
          log.entity,
          log.entityId,
          log.ipAddress,
          log.user?.name,
          log.user?.email,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query))

      const matchesAction =
        actionFilter === 'all' || log.action === actionFilter

      return matchesSearch && matchesAction
    })
  }, [logs, search, actionFilter])

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  function resetFilters() {
    setSearch('')
    setActionFilter('all')
    setPage(1)
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <TranslatedText text="Total loaded records" />
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {logs.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <TranslatedText text="Available actions" />
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {actions.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <TranslatedText text="Search results" />
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {filteredLogs.length}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
           placeholder={translate("Search action, user, entity or IP address...")}
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-indigo-950" />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={actionFilter}
              onChange={(event) => {
                setActionFilter(event.target.value)
                setPage(1)
              }}
              className="min-w-36 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="all"><TranslatedText text="All actions" /></option>
              {actions.map((action) => (
             <option key={action} value={action}>
  {translate(action.replace(/_/g, ' '))}
</option>
              ))}
            </select>

            <button
              type="button"
              onClick={resetFilters}
              title={translate("Reset filters")}
              className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-5 py-4"><TranslatedText text="User" /></th>
                <th className="px-5 py-4"><TranslatedText text="Action" /></th>
                <th className="px-5 py-4"><TranslatedText text="Entity" /></th>
                <th className="px-5 py-4"><TranslatedText text="IP Address" /></th>
                <th className="px-5 py-4"><TranslatedText text="Date & Time" /></th>
                <th className="px-5 py-4"><TranslatedText text="Details" /></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedLogs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        <User className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                     <p className="font-medium text-slate-900 dark:text-white">
  {log.user?.name || <TranslatedText text="Unknown user" />}
</p>
<p className="max-w-48 truncate text-xs text-slate-500 dark:text-slate-400">
  {log.user?.email || log.userId || <TranslatedText text="System" />}
</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getActionColor(log.action)}`}
                    >
                      {log.action}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800 dark:text-slate-200">
                      {log.entity}
                    </p>
                    {log.entityId && (
                     <p className="max-w-32 truncate text-xs text-slate-500">
  <TranslatedText text="ID" />: {log.entityId}</p>
                    )}
                  </td>

                  <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                   <span className="flex items-center gap-2">
  <Globe className="h-4 w-4 text-slate-400" />
  {log.ipAddress || <TranslatedText text="Not recorded" />}
</span>
                  </td>

                  <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <Clock className="h-4 w-4 text-slate-400" />
                     {formatDate(log.createdAt, language)}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-2 text-indigo-600 hover:text-indigo-800 dark:text-indigo-400">
                        <FileText className="h-4 w-4" />
                        <TranslatedText text="View" />
                      </summary>
                      <pre className="mt-2 max-w-xs overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-100 p-3 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                        {JSON.stringify(log.metadata ?? {}, null, 2)}
                      </pre>
                    </details>
                  </td>
                </tr>
              ))}

              {paginatedLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <ClipboardList className="mx-auto mb-3 h-9 w-9 text-slate-300 dark:text-slate-600" />
                    <p className="font-medium text-slate-700 dark:text-slate-300">
                      <TranslatedText text="No audit logs found" />
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      <TranslatedText text="Try changing your search or filter." />
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
         <p className="text-sm text-slate-500 dark:text-slate-400">
  <TranslatedText text="Showing" />{' '}
  {filteredLogs.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}
  {' '}<TranslatedText text="to" />{' '}
  {Math.min(currentPage * PAGE_SIZE, filteredLogs.length)}
  {' '}<TranslatedText text="of" />{' '}
  {filteredLogs.length}
  {' '}<TranslatedText text="records" />
</p>

          <div className="flex items-center gap-2">
  <button
  type="button"
  aria-label={translate("Previous page")}
  disabled={currentPage <= 1}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-sm text-slate-600 dark:text-slate-300">
              <TranslatedText text="Page" /> {currentPage} <TranslatedText text="of" /> {totalPages}
            </span>

            <button
            type="button"
            aria-label={translate("Next page")}
            disabled={currentPage >= totalPages}
              onClick={() =>
                setPage((previous) => Math.min(totalPages, previous + 1)) }
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800" >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
