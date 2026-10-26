'use client'

import { useState } from 'react'
import { MessageSquare, Clock, CheckCircle, AlertCircle, Search } from 'lucide-react'
import { cn } from '../../../../lib/utils'

const inquiries = [
  { id: '1', name: 'Alice Brown', email: 'alice@example.com', subject: 'Cannot upload large files', category: 'Technical Support', status: 'OPEN', date: '2 hours ago', message: 'I am trying to upload a 2GB video but it fails after 50%...' },
  { id: '2', name: 'Bob Davis', email: 'bob@example.com', subject: 'How to share folders?', category: 'General Questions', status: 'IN_PROGRESS', date: '1 day ago', message: 'Can you explain how the family sharing feature works?' },
  { id: '3', name: 'Carol Evans', email: 'carol@example.com', subject: 'Billing question', category: 'Other', status: 'RESOLVED', date: '3 days ago', message: 'I have a question about my storage quota...' },
]

const statusColors: Record<string, string> = {
  OPEN: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
  IN_PROGRESS: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  RESOLVED: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
  CLOSED: 'bg-slate-100 dark:bg-slate-700 text-slate-500',
}

export default function AdminSupportPage() {
  const [search, setSearch] = useState('')
  const filtered = inquiries.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.subject.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Support Inquiries</h1>
        <div className="flex gap-2 text-sm text-muted">
          <span className="text-red-500 font-medium">2 open</span>
          <span>·</span>
          <span>1 in progress</span>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search inquiries..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-10 py-2" />
      </div>

      <div className="space-y-3">
        {filtered.map(({ id, name, email, subject, category, status, date, message }) => (
          <div key={id} className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-slate-800 dark:text-slate-200 text-sm">{name}</p>
                    <span className="text-xs text-muted">·</span>
                    <span className="text-xs text-muted">{email}</span>
                    <span className={cn('badge text-xs', statusColors[status])}>{status.replace('_', ' ')}</span>
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-white mt-1">{subject}</p>
                  <p className="text-xs text-muted mt-0.5">{category}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">{message}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <div className="flex items-center gap-1 text-xs text-muted">
                  <Clock className="h-3.5 w-3.5" />
                  {date}
                </div>
                <button className="text-xs text-primary-600 dark:text-primary-400 hover:underline">View & Reply</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
