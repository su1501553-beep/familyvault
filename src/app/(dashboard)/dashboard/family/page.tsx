
'use client'
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from 'react'
import {
  Users,
  UserPlus,
  Mail,
  Shield,
  Crown,
  Eye,
  Plus,
  Check,
  X,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { cn } from '../../../../lib/utils'
import { useLanguage } from '../../../../components/providers/LanguageProvider'

type FamilyRole = 'OWNER' | 'FOLDER_MANAGER' | 'CONTRIBUTOR' | 'VIEWER'

type FamilyMember = {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  role: FamilyRole
}

type Family = {
  id: string
  name: string
  createdAt: string
  memberCount: number
  members: FamilyMember[]
  role: FamilyRole
}

const roleColors: Record<FamilyRole, string> = {
  OWNER:
    'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  CONTRIBUTOR:
    'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  FOLDER_MANAGER:
    'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
  VIEWER:
    'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400',
}

const roleIcons = {
  OWNER: Crown,
  CONTRIBUTOR: Shield,
  FOLDER_MANAGER: Shield,
  VIEWER: Eye,
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase()
}

function formatDate(date: string, language: 'en' | 'am') {
  return new Intl.DateTimeFormat(language === 'am' ? 'am-ET' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(date))
}

export default function FamilyPage() {
  const { translate, language } = useLanguage()
  const [families, setFamilies] = useState<Family[]>([])
  const [selectedFamilyId, setSelectedFamilyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<FamilyRole>('VIEWER')
  const [sendingInvite, setSendingInvite] = useState(false)

  const [showCreate, setShowCreate] = useState(false)
  const [familyName, setFamilyName] = useState('')
  const [creatingFamily, setCreatingFamily] = useState(false)

  const loadFamilies = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/families', {
        method: 'GET',
        cache: 'no-store',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load families.')
      }

      const loadedFamilies: Family[] = data.families || []

      setFamilies(loadedFamilies)

      setSelectedFamilyId(currentId => {
        if (loadedFamilies.some(family => family.id === currentId)) {
          return currentId
        }

        return loadedFamilies[0]?.id || ''
      })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadFamilies()
  }, [loadFamilies])

  const selectedFamily = families.find(
    family => family.id === selectedFamilyId
  )

  async function handleCreateFamily(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (familyName.trim().length < 2) {
      setError('Family name must contain at least 2 characters.')
      return
    }

    setCreatingFamily(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/families', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: familyName.trim() }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not create family.')
      }

      setFamilyName('')
      setShowCreate(false)
      setSuccess('Your family was created successfully.')

      await loadFamilies()

      if (data.family?.id) {
        setSelectedFamilyId(data.family.id)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not create family.'
      )
    } finally {
      setCreatingFamily(false)
    }
  }

  async function handleSendInvitation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!selectedFamily) {
      setError('Please select a family first.')
      return
    }

    const normalizedEmail = inviteEmail.trim().toLowerCase()

    if (!normalizedEmail) {
      setError('Please enter an email address.')
      return
    }

    setSendingInvite(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/family/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          familyId: selectedFamily.id,
          email: normalizedEmail,
          role: inviteRole,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Could not send invitation.')
      }

      setInviteEmail('')
      setInviteRole('VIEWER')
      setShowInvite(false)
      setSuccess(
        translate('Invitation request submitted for {email}.').replace(
          '{email}',
          normalizedEmail
        )
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send invitation.'
      )
    } finally {
      setSendingInvite(false)
    }
  }

  const canInvite =
    selectedFamily?.role === 'OWNER' ||
    selectedFamily?.role === 'FOLDER_MANAGER'

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {translate('Family Space')}
          </h1>
          <p className="text-muted text-sm mt-0.5">
            {translate('Manage your family group and sharing permissions')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setShowCreate(true)
              setShowInvite(false)
              setError('')
            }}
            className="btn-outline text-sm py-2 px-4"
          >
            <Plus className="h-4 w-4" />
            {translate('Create Family')}
          </button>

          {selectedFamily && canInvite && (
            <button
              onClick={() => {
                setShowInvite(true)
                setShowCreate(false)
                setError('')
              }}
              className="btn-primary text-sm py-2 px-4"
            >
              <UserPlus className="h-4 w-4" />
              {translate('Invite Member')}
            </button>
          )}
        </div>
      </div>

      {/* Feedback messages */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-3 text-sm text-red-700 dark:text-red-300">
          <X className="h-4 w-4 mt-0.5 shrink-0" />
          <p className="flex-1">{translate(error)}</p>
          <button onClick={() => setError('')} aria-label={translate('Dismiss error')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800 p-3 text-sm text-green-700 dark:text-green-300">
          <Check className="h-4 w-4 mt-0.5 shrink-0" />
          <p className="flex-1">{translate(success)}</p>
          <button onClick={() => setSuccess('')} aria-label={translate('Dismiss message')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card flex items-center justify-center gap-3 py-12">
          <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
          <p className="text-sm text-muted">{translate('Loading your family information...')}</p>
        </div>
      )}

      {!loading && (
        <>
          {/* Create family form */}
          {showCreate && (
            <form
              onSubmit={handleCreateFamily}
              className="card border-primary-200 dark:border-primary-800 space-y-4"
            >
              <h3 className="font-bold text-slate-900 dark:text-white">
                {translate('Create a Family')}
              </h3>

              <input
                type="text"
                value={familyName}
                onChange={e => setFamilyName(e.target.value)}
                placeholder={translate('Enter family name')}
                maxLength={100}
                required
                className="input-field py-2"
              />

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={creatingFamily}
                  className="btn-primary text-sm py-2 px-4 disabled:opacity-60"
                >
                  {creatingFamily ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {translate(creatingFamily ? 'Creating...' : 'Create Family')}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="btn-outline text-sm py-2 px-4"
                >
                  <X className="h-4 w-4" />
                  {translate('Cancel')}
                </button>
              </div>
            </form>
          )}

          {/* Family selection */}
          {families.length > 1 && (
            <div>
              <label
                htmlFor="family-select"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
              >
                {translate('Select Family')}
              </label>

              <select
                id="family-select"
                value={selectedFamilyId}
                onChange={e => setSelectedFamilyId(e.target.value)}
                className="input-field py-2"
              >
                {families.map(family => (
                  <option key={family.id} value={family.id}>
                    {family.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* No family state */}
          {families.length === 0 && (
            <div className="card text-center py-12 space-y-3">
              <Users className="h-12 w-12 mx-auto text-slate-400" />

              <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                {translate("You don't belong to a family yet")}
              </h2>

              <p className="text-sm text-muted max-w-md mx-auto">
                {translate('Create a family group to organize and share files with your family members.')}
              </p>

              <button
                onClick={() => setShowCreate(true)}
                className="btn-primary text-sm py-2 px-4 mx-auto"
              >
                <Plus className="h-4 w-4" />
                {translate('Create Your Family')}
              </button>
            </div>
          )}

          {selectedFamily && (
            <>
              {/* Family card */}
              <div className="card bg-gradient-to-r from-primary-50 to-navy-50 dark:from-primary-900/20 dark:to-navy-900/20 border-primary-100 dark:border-primary-800">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center shrink-0">
                      <Users className="h-8 w-8 text-white" />
                    </div>

                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {selectedFamily.name}
                      </h2>

                      <p className="text-muted text-sm">
                {selectedFamily.memberCount}{' '}
                {translate(selectedFamily.memberCount === 1 ? 'member' : 'members')}
                {' · '}
                {translate('Created {date}').replace('{date}', formatDate(selectedFamily.createdAt, language))}
                      </p>

                      <div className="flex -space-x-2 mt-2">
                        {selectedFamily.members.slice(0, 6).map(member => (
                          <div
                            key={member.id}
                            title={member.name}
                            className="w-7 h-7 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white dark:border-slate-800 overflow-hidden"
                          >
                            {member.avatarUrl ? (
                              <img
                                src={member.avatarUrl}
                                alt={member.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              getInitials(member.name)
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={loadFamilies}
                    title={translate('Refresh family information')}
                    className="p-2 rounded-lg hover:bg-white/60 dark:hover:bg-slate-800/60 text-slate-500"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Invitation form */}
              {showInvite && (
                <form
                  onSubmit={handleSendInvitation}
                  className="card border-primary-200 dark:border-primary-800 space-y-4"
                >
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {translate('Invite a Family Member')}
                  </h3>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

                      <input
                        type="email"
                        placeholder={translate('Email address')}
                        value={inviteEmail}
                        onChange={e => setInviteEmail(e.target.value)}
                        required
                        className="input-field pl-10 py-2"
                      />
                    </div>

                    <select
                      value={inviteRole}
                      onChange={e =>
                        setInviteRole(e.target.value as FamilyRole)
                      }
                      className="input-field py-2 sm:w-44"
                    >
                      <option value="VIEWER">{translate('Viewer')}</option>
                      <option value="CONTRIBUTOR">{translate('Contributor')}</option>
                      <option value="FOLDER_MANAGER">{translate('Folder Manager')}</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={sendingInvite}
                      className="btn-primary text-sm py-2 px-4 disabled:opacity-60"
                    >
                      {sendingInvite ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                      {translate(sendingInvite ? 'Sending...' : 'Send Invitation')}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowInvite(false)}
                      disabled={sendingInvite}
                      className="btn-outline text-sm py-2 px-4"
                    >
                      <X className="h-4 w-4" />
                      {translate('Cancel')}
                    </button>
                  </div>
                </form>
              )}

              {/* Members */}
              <div className="card space-y-3">
                <h2 className="font-bold text-slate-900 dark:text-white">
                  {translate('Members ({count})').replace('{count}', String(selectedFamily.members.length))}
                </h2>

                {selectedFamily.members.length === 0 ? (
                  <p className="text-sm text-muted py-4">
                    {translate('No members found in this family.')}
                  </p>
                ) : (
                  selectedFamily.members.map(member => {
                    const RoleIcon = roleIcons[member.role] || Eye

                    return (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl"
                      >
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                          {member.avatarUrl ? (
                            <img
                              src={member.avatarUrl}
                              alt={member.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            getInitials(member.name)
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-200 text-sm">
                            {member.name}
                          </p>

                          <p className="text-xs text-muted truncate">
                            {member.email}
                          </p>
                        </div>

                        <span
                          className={cn(
                            'badge text-xs shrink-0',
                            roleColors[member.role]
                          )}
                        >
                          <RoleIcon className="h-3 w-3" />
                          {translate(member.role === 'OWNER' ? 'Family Owner' : member.role === 'FOLDER_MANAGER' ? 'Folder Manager' : member.role === 'CONTRIBUTOR' ? 'Contributor' : 'Viewer')}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            </>
          )}

          {/* Permission descriptions */}
          <div className="card space-y-3">
            <h2 className="font-bold text-slate-900 dark:text-white">
              {translate('Permission Levels')}
            </h2>

            {[
              {
                role: 'Viewer',
                desc: 'Can view and download shared files.',
                color: 'text-slate-600 dark:text-slate-400',
              },
              {
                role: 'Contributor',
                desc: 'Can view, download, upload, and modify shared content.',
                color: 'text-blue-600 dark:text-blue-400',
              },
              {
                role: 'Folder Manager',
                desc: 'Can manage designated shared folders and their contents.',
                color: 'text-purple-600 dark:text-purple-400',
              },
              {
                role: 'Family Owner',
                desc: 'Manages the family group, membership, roles, and settings.',
                color: 'text-yellow-600 dark:text-yellow-400',
              },
            ].map(({ role, desc, color }) => (
              <div key={role} className="flex items-start gap-3">
                <Shield
                  className={`h-4 w-4 mt-0.5 shrink-0 ${color}`}
                />

                <div>
                  <p className={`text-sm font-semibold ${color}`}>
                    {translate(role)}
                  </p>
                  <p className="text-xs text-muted">{translate(desc)}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
