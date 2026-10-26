'use client'

import { useState } from 'react'
import { Users, UserPlus, Mail, Shield, Crown, Eye, Trash2, Plus, Check, X } from 'lucide-react'
import { cn } from '../../../../lib/utils'

const members = [
  { id: '1', name: 'You (Owner)', email: 'demo@example.com', role: 'OWNER', avatar: 'YO', joined: 'Jan 2024' },
  { id: '2', name: 'Sarah Johnson', email: 'sarah@example.com', role: 'CONTRIBUTOR', avatar: 'SJ', joined: 'Feb 2024' },
  { id: '3', name: 'Mike Johnson', email: 'mike@example.com', role: 'VIEWER', avatar: 'MJ', joined: 'Mar 2024' },
]

const roleColors: Record<string, string> = {
  OWNER: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  CONTRIBUTOR: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  FOLDER_MANAGER: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
  VIEWER: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400',
}

const roleIcons: Record<string, React.ElementType> = {
  OWNER: Crown,
  CONTRIBUTOR: Shield,
  FOLDER_MANAGER: Shield,
  VIEWER: Eye,
}

export default function FamilyPage() {
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('VIEWER')

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Family Space</h1>
          <p className="text-muted text-sm mt-0.5">Manage your family group and sharing permissions</p>
        </div>
        <button onClick={() => setShowInvite(true)} className="btn-primary text-sm py-2 px-4">
          <UserPlus className="h-4 w-4" />
          Invite Member
        </button>
      </div>

      {/* Family Card */}
      <div className="card bg-gradient-to-r from-primary-50 to-navy-50 dark:from-primary-900/20 dark:to-navy-900/20 border-primary-100 dark:border-primary-800">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center">
            <Users className="h-8 w-8 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">The Johnson Family</h2>
            <p className="text-muted text-sm">{members.length} members · Created January 2024</p>
            <div className="flex -space-x-2 mt-2">
              {members.map(m => (
                <div key={m.id} className="w-7 h-7 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white dark:border-slate-800">
                  {m.avatar}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Invite Form */}
      {showInvite && (
        <div className="card border-primary-200 dark:border-primary-800 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white">Invite a Family Member</h3>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input type="email" placeholder="Email address" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                className="input-field pl-10 py-2" />
            </div>
            <select value={inviteRole} onChange={e => setInviteRole(e.target.value)}
              className="input-field py-2 w-40">
              <option value="VIEWER">Viewer</option>
              <option value="CONTRIBUTOR">Contributor</option>
              <option value="FOLDER_MANAGER">Folder Manager</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary text-sm py-2 px-4"><Check className="h-4 w-4" />Send Invitation</button>
            <button onClick={() => setShowInvite(false)} className="btn-outline text-sm py-2 px-4"><X className="h-4 w-4" />Cancel</button>
          </div>
        </div>
      )}

      {/* Members */}
      <div className="card space-y-3">
        <h2 className="font-bold text-slate-900 dark:text-white">Members ({members.length})</h2>
        {members.map(({ id, name, email, role, avatar, joined }) => {
          const RoleIcon = roleIcons[role] ?? Eye
          return (
            <div key={id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 dark:text-slate-200 text-sm">{name}</p>
                <p className="text-xs text-muted truncate">{email}</p>
                <p className="text-xs text-muted">Joined {joined}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('badge text-xs', roleColors[role])}>
                  <RoleIcon className="h-3 w-3" />
                  {role.replace('_', ' ')}
                </span>
                {role !== 'OWNER' && (
                  <button className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Roles explanation */}
      <div className="card space-y-3">
        <h2 className="font-bold text-slate-900 dark:text-white">Permission Levels</h2>
        {[
          { role: 'Viewer', desc: 'Can view and download shared files', color: 'text-slate-600 dark:text-slate-400' },
          { role: 'Contributor', desc: 'Can view, download, upload, and modify shared content', color: 'text-blue-600 dark:text-blue-400' },
          { role: 'Folder Manager', desc: 'Can manage designated shared folders and their contents', color: 'text-purple-600 dark:text-purple-400' },
          { role: 'Family Owner', desc: 'Manages the group, membership, roles, and all family settings', color: 'text-yellow-600 dark:text-yellow-400' },
        ].map(({ role, desc, color }) => (
          <div key={role} className="flex items-start gap-3">
            <Shield className={`h-4 w-4 mt-0.5 flex-shrink-0 ${color}`} />
            <div>
              <p className={`text-sm font-semibold ${color}`}>{role}</p>
              <p className="text-xs text-muted">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
