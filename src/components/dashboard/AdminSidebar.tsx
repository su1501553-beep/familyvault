
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  HardDrive,
  LifeBuoy,
  ClipboardList,
  Activity,
  Settings,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  LogOut,
  ShieldCheck,
  Bell,
  Loader2,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import ProfileAvatar from './ProfileAvatar'
import { useLanguage } from '@/components/providers/LanguageProvider'

interface AdminUser {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  role: string
}

interface AdminSidebarProps {
  user?: AdminUser | null
}

const adminNavItems = [
  {
    label: 'Overview',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    label: 'Notifications',
    href: '/admin/notifications',
    icon: Bell,
  },
  {
    label: 'Manage Users',
    href: '/admin/users',
    icon: Users,
  },
  {
    label: 'Storage',
    href: '/admin/storage',
    icon: HardDrive,
  },
  {
    label: 'Support Tickets',
    href: '/admin/support',
    icon: LifeBuoy,
  },
  {
    label: 'Audit Logs',
    href: '/admin/audit-logs',
    icon: ClipboardList,
  },
  {
    label: 'System Health',
    href: '/admin/system-health',
    icon: Activity,
  },
  {
    label: 'Settings',
    href: '/admin/settings',
    icon: Settings,
  },
]

export default function AdminSidebar({
  user,
}: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const pathname = usePathname()
  const { translate } = useLanguage()

  const adminUser = user ?? {
    id: '',
    name: 'Administrator',
    email: '',
    avatarUrl: null,
    role: 'ADMIN',
  }

  const isActive = (href: string) => {
    if (href === '/admin') {
      return pathname === '/admin'
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    )
  }

  const handleSignOut = async () => {
    if (signingOut) return

    setSigningOut(true)

    try {
      const response = await fetch('/api/auth/signout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      })

      if (!response.ok) {
        console.error(
          '[Admin Sidebar] Sign out request returned:',
          response.status
        )
      }
    } catch (error) {
      console.error(
        '[Admin Sidebar] Sign out failed:',
        error
      )
    } finally {
      window.location.replace('/signin')
    }
  }

  return (
    <aside
      className={cn(
        'relative flex h-full min-h-0 shrink-0 flex-col overflow-hidden',
        'border-r border-slate-200 bg-white shadow-sm',
        'transition-[width] duration-300 ease-in-out',
        'dark:border-slate-800 dark:bg-slate-900',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Brand */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b',
          'border-slate-200 dark:border-slate-700',
          collapsed
            ? 'justify-center px-2'
            : 'gap-3 px-5'
        )}
      >
        <Link
          href="/admin"
          aria-label={translate('FamilyVault administration')}
          className="flex min-w-0 items-center gap-3"
        >
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center',
              'rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700',
              'text-white shadow-sm shadow-indigo-500/20'
            )}
          >
            <ShieldCheck className="h-5 w-5" />
          </div>

          {!collapsed && (
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
                FamilyVault
              </h2>

              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {translate('Administration')}
              </p>
            </div>
          )}
        </Link>
      </div>

      {/* Administrator Profile */}
      <div
        className={cn(
          'shrink-0 border-b border-slate-200 py-4',
          'dark:border-slate-700',
          collapsed
            ? 'flex justify-center px-2'
            : 'px-4'
        )}
      >
        <Link
          href="/dashboard/profile"
          title={collapsed ? adminUser.name : undefined}
          aria-label={translate('Open administrator profile: {name}').replace('{name}', adminUser.name)}
          className={cn(
            'group flex min-w-0 items-center rounded-xl',
            'transition-colors hover:bg-slate-50',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
            'dark:hover:bg-slate-800/70',
            collapsed
              ? 'justify-center'
              : 'gap-3 p-2'
          )}
        >
          <ProfileAvatar
            src={adminUser.avatarUrl}
            name={adminUser.name || 'Administrator'}
            size={38}
          />

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {adminUser.name || 'Administrator'}
              </p>

              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {adminUser.email || translate('Admin account')}
              </p>

              <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <ShieldCheck className="h-3 w-3" />
                {adminUser.role.replace(/_/g, ' ')}
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav
        aria-label={translate('Administrator navigation')}
        className="min-h-0 flex-1 space-y-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-5"
      >
        {!collapsed && (
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            {translate('Main Menu')}
          </p>
        )}

        {adminNavItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? translate(item.label) : undefined}
              aria-label={translate(item.label)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex min-h-10 items-center rounded-xl',
                'py-2.5 text-sm transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                collapsed
                  ? 'justify-center px-2'
                  : 'gap-3 px-3',
                active
                  ? [
                      'bg-indigo-50 font-semibold text-indigo-700',
                      'dark:bg-indigo-500/10 dark:text-indigo-300',
                    ].join(' ')
                  : [
                      'font-medium text-slate-600',
                      'hover:bg-slate-100 hover:text-slate-900',
                      'dark:text-slate-400 dark:hover:bg-slate-800',
                      'dark:hover:text-white',
                    ].join(' ')
              )}
            >
              {active && (
                <span className="absolute bottom-2 left-0 top-2 w-1 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}

              <Icon
                aria-hidden="true"
                className={cn(
                  'h-5 w-5 shrink-0 transition-colors',
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                )}
              />

              {!collapsed && (
                <span className="min-w-0 flex-1 truncate">
                  {translate(item.label)}
                </span>
              )}

              {active && !collapsed && (
                <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="shrink-0 space-y-1 border-t border-slate-200 p-3 dark:border-slate-700">
        {/* User Dashboard */}
        <Link
          href="/dashboard"
          title={collapsed ? translate('User Dashboard') : undefined}
          aria-label={translate('Go to user dashboard')}
          className={cn(
            'group flex min-h-10 items-center rounded-xl py-2.5',
            'text-sm font-medium text-slate-600',
            'transition-colors hover:bg-slate-100 hover:text-slate-900',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
            'dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
            collapsed
              ? 'justify-center px-2'
              : 'gap-3 px-3'
          )}
        >
          <LayoutGrid className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200" />

          {!collapsed && <span>{translate('User Dashboard')}</span>}
        </Link>

        {/* Collapse Sidebar */}
        <button
          type="button"
          onClick={() =>
            setCollapsed((previous) => !previous)
          }
          title={collapsed ? translate('Expand sidebar') : translate('Collapse sidebar')}
          aria-label={
            translate(collapsed ? 'Expand sidebar' : 'Collapse sidebar')
          }
          aria-expanded={!collapsed}
          className={cn(
            'flex min-h-10 w-full items-center rounded-xl py-2.5',
            'text-sm font-medium text-slate-500',
            'transition-colors hover:bg-slate-100 hover:text-slate-900',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
            'dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
            collapsed
              ? 'justify-center px-2'
              : 'gap-3 px-3'
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5 shrink-0" />
          ) : (
            <>
              <ChevronLeft className="h-5 w-5 shrink-0" />
              <span>{translate('Collapse Sidebar')}</span>
            </>
          )}
        </button>

        {/* Sign Out */}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          title={collapsed ? translate('Sign Out') : undefined}
          aria-label={translate('Sign out')}
          className={cn(
            'flex min-h-10 w-full items-center rounded-xl py-2.5',
            'text-sm font-medium text-red-600',
            'transition-colors hover:bg-red-50',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400',
            'disabled:cursor-not-allowed disabled:opacity-60',
            'dark:text-red-400 dark:hover:bg-red-950/40',
            collapsed
              ? 'justify-center px-2'
              : 'gap-3 px-3'
          )}
        >
          {signingOut ? (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
          ) : (
            <LogOut className="h-5 w-5 shrink-0" />
          )}

          {!collapsed && (
            <span>
              {translate(signingOut ? 'Signing out...' : 'Sign Out')}
            </span>
          )}
        </button>
      </div>
    </aside>
  )
}
