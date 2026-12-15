
'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  MessageSquare,
  Clock,
  Search,
  Eye,
  X,
  Send,
  RefreshCw,
  CheckCircle,
  AlertCircle,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'
import { useLanguage } from '@/components/providers/LanguageProvider'

type InquiryStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'

type Inquiry = {
  id: string
  fullName: string
  email: string
  subject: string
  category: string
  message: string
  status: InquiryStatus
  adminNote: string | null
  createdAt: string
  updatedAt: string
}

type Counts = Record<InquiryStatus, number>

const statuses: InquiryStatus[] = [
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
]

const statusColors: Record<InquiryStatus, string> = {
  OPEN: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
  IN_PROGRESS: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  RESOLVED: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
  CLOSED: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
}

const emptyCounts: Counts = {
  OPEN: 0,
  IN_PROGRESS: 0,
  RESOLVED: 0,
  CLOSED: 0,
}

export default function AdminSupportPage() {
  const { translate, language } = useLanguage()
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [counts, setCounts] = useState<Counts>(emptyCounts)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Inquiry | null>(null)
  const [reply, setReply] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  const loadInquiries = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const params = new URLSearchParams({ page: '1' })

      if (search.trim()) params.set('search', search.trim())
      if (filter !== 'ALL') params.set('status', filter)

      const response = await fetch(`/api/admin/support?${params}`, {
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load inquiries')
      }

      setInquiries(data.inquiries)
      setCounts({ ...emptyCounts, ...data.counts })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inquiries')
    } finally {
      setLoading(false)
    }
  }, [search, filter])

  useEffect(() => {
    loadInquiries()
  }, [loadInquiries])

  async function updateInquiry(status?: InquiryStatus, sendReply = false) {
    if (!selected) return

    if (sendReply && !reply.trim()) {
      setNotice('Please write a reply before sending.')
      return
    }

    setSaving(true)
    setNotice('')

    try {
      const body: {
        id: string
        status?: InquiryStatus
        reply?: string
      } = { id: selected.id }

      if (status) body.status = status
      if (sendReply) body.reply = reply.trim()

      const response = await fetch('/api/admin/support', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to update inquiry')
      }

      setNotice(data.message || 'Inquiry updated successfully.')

      if (sendReply) setReply('')

      setSelected(data.inquiry)
      await loadInquiries()
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  function openInquiry(inquiry: Inquiry) {
    setSelected(inquiry)
    setReply('')
    setNotice('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('Support Inquiries')}
          </h1>
          <p className="text-sm text-muted mt-1">
            {translate('View messages and respond to your users.')}
          </p>
        </div>

        <button
          onClick={loadInquiries}
          disabled={loading}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          {translate('Refresh')}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statuses.map(status => (
          <button
            key={status}
            onClick={() => setFilter(filter === status ? 'ALL' : status)}
            className={cn(
              'card text-left transition-all',
              filter === status && 'ring-2 ring-primary-500'
            )}
          >
            <p className="text-sm text-muted">{translate(status.replace('_', ' '))}</p>
            <p className="text-2xl font-bold mt-1">{counts[status]}</p>
          </button>
        ))}
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder={translate('Search by name, email or subject...')}
          value={search}
          onChange={event => setSearch(event.target.value)}
          className="input-field w-full pl-10 py-2"
        />
      </div>

      {filter !== 'ALL' && (
        <button
          onClick={() => setFilter('ALL')}
          className="text-sm text-primary-600 hover:underline"
        >
          {translate('Clear status filter')}
        </button>
      )}

      {error && (
        <div role="alert" className="card text-red-600 dark:text-red-400">
          <AlertCircle className="inline h-4 w-4 mr-2" />
          {translate(error)}
        </div>
      )}

      {loading ? (
        <div className="card text-center py-10 text-muted">
          {translate('Loading support inquiries...')}
        </div>
      ) : inquiries.length === 0 ? (
        <div className="card text-center py-12">
          <MessageSquare className="h-10 w-10 mx-auto text-slate-400 mb-3" />
          <p className="font-semibold">{translate('No inquiries found')}</p>
          <p className="text-sm text-muted mt-1">
            {translate('New user messages will appear here.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {inquiries.map(inquiry => (
            <div key={inquiry.id} className="card">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {inquiry.fullName}
                    </p>
                    <span className="text-xs text-muted">{inquiry.email}</span>
                    <span className={cn(
                      'badge text-xs',
                      statusColors[inquiry.status]
                    )}>
                      {translate(inquiry.status.replace('_', ' '))}
                    </span>
                  </div>

                  <h2 className="font-semibold mt-2">
                    {inquiry.subject}
                  </h2>

                  <p className="text-xs text-muted mt-1">
                    {inquiry.category} · {new Date(inquiry.createdAt).toLocaleString(language === 'am' ? 'am-ET' : 'en-US')}
                  </p>

                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 line-clamp-2">
                    {inquiry.message}
                  </p>
                </div>

                <button
                  onClick={() => openInquiry(inquiry)}
                  className="flex shrink-0 items-center justify-center gap-2 text-sm text-primary-600 dark:text-primary-400 hover:underline"
                >
                  <Eye className="h-4 w-4" />
                  {translate('View & Reply')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setSelected(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-title"
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-slate-900 shadow-2xl"
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
              <h2 id="inquiry-title" className="text-lg font-bold">
                {translate('Support Inquiry')}
              </h2>

              <button
                onClick={() => setSelected(null)}
                aria-label={translate('Close inquiry')}
                className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div>
                <p className="text-sm text-muted">{translate('From')}</p>
                <p className="font-semibold">{selected.fullName}</p>
                <p className="text-sm text-primary-600">{selected.email}</p>
              </div>

              <div>
                <p className="text-sm text-muted">{translate('Subject')}</p>
                <h3 className="font-semibold">{selected.subject}</h3>
                <p className="text-xs text-muted mt-1">
                  {selected.category} · {new Date(selected.createdAt).toLocaleString(language === 'am' ? 'am-ET' : 'en-US')}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted mb-2">{translate("User's message")}</p>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-4 text-sm whitespace-pre-wrap">
                  {selected.message}
                </div>
              </div>

              {selected.adminNote && (
                <div>
                  <p className="text-sm text-muted mb-2">{translate('Previous admin reply')}</p>
                  <div className="rounded-lg bg-blue-50 dark:bg-blue-950/40 p-4 text-sm whitespace-pre-wrap">
                    {selected.adminNote}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold mb-2">
                  {translate('Inquiry status')}
                </label>

                <select
                  value={selected.status}
                  onChange={event => updateInquiry(event.target.value as InquiryStatus)}
                  disabled={saving}
                  className="input-field w-full"
                >
                  {statuses.map(status => (
                    <option key={status} value={status}>
                      {translate(status.replace('_', ' '))}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  {translate('Write a reply')}
                </label>

                <textarea
                  value={reply}
                  onChange={event => setReply(event.target.value)}
                  rows={5}
                  maxLength={5000}
                  placeholder={translate('Write your response to the user...')}
                  className="input-field w-full resize-y"
                />

                <p className="text-xs text-muted text-right mt-1">
                  {reply.length}/5000
                </p>
              </div>

          {notice && (
                <p role="status" className="text-sm text-primary-600 dark:text-primary-400">
                  {translate(notice)}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm"
                >
                  {translate('Close')}
                </button>

                <button
                  onClick={() => updateInquiry(undefined, true)}
                  disabled={saving || !reply.trim()}
                  className="btn-primary flex items-center gap-2 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {saving ? 'Sending...' : 'Send Reply'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
