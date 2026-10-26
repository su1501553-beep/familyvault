'use client'

import { useState } from 'react'
import { Search, Filter, CheckCircle, XCircle, UserCheck, UserX, Shield, MoreVertical } from 'lucide-react'
import { cn } from '../../../../lib/utils'

const users = [
  { id: '1', name: 'Alice Brown', email: 'alice@example.com', role: 'USER', isActive: true, verified: true, storage: '2.1 GB', quota: '15 GB', joined: 'Oct 12, 2026' },
  { id: '2', name: 'Bob Davis', email: 'bob@example.com', role: 'USER', isActive: true, verified: false, storage: '450 MB', quota: '15 GB', joined: 'Oct 10, 2026' },
  { id: '3', name: 'Carol Evans', email: 'carol@example.com', role: 'ADMIN', isActive: true, verified: true, storage: '8.3 GB', quota: '50 GB', joined: 'Sep 5, 2026' },
  { id: '4', name: 'David Foster', email: 'david@example.com', role: 'USER', isActive: false, verified: true, storage: '1.2 GB', quota: '15 GB', joined: 'Aug 20, 2026' },
]

export default function AdminUsersPage() {
  const [search, setSearch] = useState('')
  const filtered = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User Management</h1>
        <div className="text-sm text-muted">{users.length} total users</div>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-10 py-2" />
        </div>
        <button className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-600 dark:text-slate-400">
          <Filter className="h-4 w-4" />Filter
        </button>
      </div>

      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700">
            <tr>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">User</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden md:table-cell">Role</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden lg:table-cell">Storage</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider">Status</th>
              <th className="text-left p-4 text-xs font-semibold text-muted uppercase tracking-wider hidden xl:table-cell">Joined</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {filtered.map(({ id, name, email, role, isActive, verified, storage, quota, joined }) => (
              <tr key={id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-200">{name}</p>
                      <p className="text-xs text-muted">{email}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 hidden md:table-cell">
                  <span className={cn('badge text-xs', role === 'ADMIN' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400')}>
                    {role === 'ADMIN' && <Shield className="h-3 w-3" />}
                    {role}
                  </span>
                </td>
                <td className="p-4 hidden lg:table-cell">
                  <div>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{storage} / {quota}</p>
                    <div className="h-1 bg-slate-100 dark:bg-slate-700 rounded-full mt-1 w-24">
                      <div className="h-full bg-primary-500 rounded-full" style={{ width: `${(parseFloat(storage) / parseFloat(quota)) * 100}%` }} />
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      {isActive ? <UserCheck className="h-3.5 w-3.5 text-green-500" /> : <UserX className="h-3.5 w-3.5 text-red-400" />}
                      <span className={`text-xs ${isActive ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>{isActive ? 'Active' : 'Suspended'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {verified ? <CheckCircle className="h-3 w-3 text-green-500" /> : <XCircle className="h-3 w-3 text-yellow-500" />}
                      <span className={`text-xs ${verified ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>{verified ? 'Verified' : 'Unverified'}</span>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-muted text-xs hidden xl:table-cell">{joined}</td>
                <td className="p-4">
                  <button className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600 hover:text-slate-600">
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
