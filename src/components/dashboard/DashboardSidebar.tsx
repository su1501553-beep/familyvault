
'use client'

import { useEffect, useState } from 'react'
import type { ElementType } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FolderOpen,
  Clock,
  Star,
  Share2,
  Users,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  Trash2,
  HardDrive,
  Bell,
  User,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Upload,
  Loader2,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import ProfileAvatar from './ProfileAvatar'
import { useLanguage } from '@/components/providers/LanguageProvider'

interface DashboardUser {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  role: string
}

interface DashboardSidebarProps {
  user?: DashboardUser
}

type NavLinkItem = {
  type: 'link'
  label: string
  href: string
  icon: ElementType
}

type NavDividerItem = {
  type: 'divider'
  label: string
}

type NavItem = NavLinkItem | NavDividerItem

type ProfileUpdateDetail = {
  id?: string
  name?: string
  email?: string
  avatarUrl?: string | null
  role?: string
  user?: Partial<DashboardUser>
}

const navItems: NavItem[] = [
  {
    type: 'link',
    label: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    type: 'link',
    label: 'My Files',
    href: '/dashboard/files',
    icon: FileText,
  },
  {
    type: 'link',
    label: 'My Folders',
    href: '/dashboard/folders',
    icon: FolderOpen,
  },
  {
    type: 'link',
    label: 'Recent',
    href: '/dashboard/recent',
    icon: Clock,
  },
  {
    type: 'link',
    label: 'Favorites',
    href: '/dashboard/favorites',
    icon: Star,
  },
  {
    type: 'link',
    label: 'Shared with Me',
    href: '/dashboard/shared-with-me',
    icon: Share2,
  },
  {
    type: 'link',
    label: 'Shared by Me',
    href: '/dashboard/shared-by-me',
    icon: Share2,
  },
  {
    type: 'link',
    label: 'Family Space',
    href: '/dashboard/family',
    icon: Users,
  },

  { type: 'divider', label: 'Media' },

  {
    type: 'link',
    label: 'Documents',
    href: '/dashboard/documents',
    icon: FileText,
  },
  {
    type: 'link',
    label: 'Images',
    href: '/dashboard/images',
    icon: ImageIcon,
  },
  {
    type: 'link',
    label: 'Videos',
    href: '/dashboard/videos',
    icon: Video,
  },
  {
    type: 'link',
    label: 'Music & Audio',
    href: '/dashboard/music',
    icon: Music,
  },
  {
    type: 'link',
    label: 'Archives',
    href: '/dashboard/archives',
    icon: Archive,
  },

  { type: 'divider', label: 'Account' },

  {
    type: 'link',
    label: 'Trash',
    href: '/dashboard/trash',
    icon: Trash2,
  },
  {
    type: 'link',
    label: 'Storage',
    href: '/dashboard/storage',
    icon: HardDrive,
  },
  {
    type: 'link',
    label: 'Notifications',
    href: '/dashboard/notifications',
    icon: Bell,
  },
  {
    type: 'link',
    label: 'Profile',
    href: '/dashboard/profile',
    icon: User,
  },
  {
    type: 'link',
    label: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
  },
  {
    type: 'link',
    label: 'Help & Support',
    href: '/dashboard/help',
    icon: HelpCircle,
  },
]

export default function DashboardSidebar({
  user,
}: DashboardSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [displayUser, setDisplayUser] = useState<
    DashboardUser | undefined
  >(user)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const pathname = usePathname()
  const { translate } = useLanguage()

  // Keep the sidebar synchronized with the authenticated user.
useEffect(() => {
  setDisplayUser(user)
}, [user])

  // Load the latest profile information.
  useEffect(() => {
    const controller = new AbortController()

    async function loadProfile() {
      try {
        const response = await fetch('/api/profile', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        })

        if (!response.ok) return

        const result = await response.json()

        if (
          controller.signal.aborted ||
          !result?.success ||
          !result?.user
        ) {
          return
        }

        const profile = result.user

        if (
          typeof profile.id !== 'string' ||
          typeof profile.name !== 'string' ||
          typeof profile.email !== 'string'
        ) {
          return
        }

        setDisplayUser({
          id: profile.id,
          name: profile.name,
          email: profile.email,
          avatarUrl:
            typeof profile.avatarUrl === 'string'
              ? profile.avatarUrl
              : null,
          role:
            typeof profile.role === 'string'
              ? profile.role
              : 'USER',
        })
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return
        }

        console.error(
          '[Dashboard sidebar] Profile loading failed:',
          error
        )
      }
    }

    void loadProfile()

    return () => {
      controller.abort()
    }
  }, [user?.id])

  // Listen for profile updates from other dashboard components.
  useEffect(() => {
    function handleProfileUpdate(event: Event) {
      const customEvent =
        event as CustomEvent<ProfileUpdateDetail>

      const detail = customEvent.detail

      if (!detail) return

      const updatedUser = detail.user ?? detail

      setDisplayUser((previous) => {
        if (!previous) return user

        return {
          ...previous,
          ...(typeof updatedUser.id === 'string'
            ? { id: updatedUser.id }
            : {}),
          ...(typeof updatedUser.name === 'string'
            ? { name: updatedUser.name }
            : {}),
          ...(typeof updatedUser.email === 'string'
            ? { email: updatedUser.email }
            : {}),
          ...(updatedUser.avatarUrl !== undefined
            ? { avatarUrl: updatedUser.avatarUrl }
            : {}),
          ...(typeof updatedUser.role === 'string'
            ? { role: updatedUser.role }
            : {}),
        }
      })
    }

    window.addEventListener(
      'familyvault:profile-updated',
      handleProfileUpdate
    )

    return () => {
      window.removeEventListener(
        'familyvault:profile-updated',
        handleProfileUpdate
      )
    }
  }, [user])

  // Sign out.
  const handleSignOut = async () => {
    if (isSigningOut) return

    setIsSigningOut(true)

    try {
      await fetch('/api/auth/signout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
      })
    } catch (error) {
      console.error(
        '[Dashboard sidebar] Sign out request failed:',
        error
      )
    } finally {
      window.location.replace('/signin')
    }
  }

  return (
    <aside
      className={cn(
        'relative flex h-full min-h-0 flex-shrink-0 flex-col overflow-hidden border-r border-slate-200 bg-white shadow-sm transition-[width] duration-300 ease-in-out dark:border-slate-700 dark:bg-slate-900',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          'flex h-16 flex-shrink-0 items-center gap-3 border-b border-slate-100 px-4 dark:border-slate-800',
          collapsed && 'justify-center px-2'
        )}
      >
        <Link
          href="/dashboard"
          aria-label={translate('FamilyVault dashboard')}
          className="flex min-w-0 items-center gap-3"
        >
          <div className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-800">
            <Image
              src="/images/family-logo.webp"
              alt="FamilyVault"
              fill
              sizes="36px"
              priority
              className="object-contain p-0.5"
            />
          </div>

          {!collapsed && (
            <div className="min-w-0">
              <span className="block whitespace-nowrap text-base font-bold tracking-tight text-slate-900 dark:text-white">
                FamilyVault
              </span>

              <span className="block text-[10px] font-medium uppercase tracking-[0.15em] text-slate-400">
                {translate('Your family space')}
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Upload Button */}
      <div
        className={cn(
          'flex-shrink-0 p-3',
          collapsed && 'px-2'
        )}
      >
        <Link
          href="/dashboard/files?upload=true"
          title={collapsed ? translate('Upload Files') : undefined}
          aria-label={translate('Upload Files')}
          className={cn(
            'group flex min-h-10 items-center justify-center gap-2.5 rounded-xl bg-primary-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm shadow-primary-600/20 transition-all duration-200 hover:bg-primary-700 hover:shadow-md hover:shadow-primary-600/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
            !collapsed && 'justify-start'
          )}
        >
          <Upload className="h-4 w-4 flex-shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5" />

          {!collapsed && <span>{translate('Upload Files')}</span>}
        </Link>
      </div>

      {/* Navigation */}
      <nav
        aria-label={translate('Dashboard navigation')}
        className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-2 pb-3 pt-1"
      >
        {navItems.map((item, index) => {
          if (item.type === 'divider') {
            return (
              <div
                key={`divider-${index}`}
                className="pt-4"
              >
                {!collapsed ? (
                  <div className="px-3 pb-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                      {translate(item.label)}
                    </span>
                  </div>
                ) : (
                  <div className="mx-2 my-2 border-t border-slate-200 dark:border-slate-700" />
                )}
              </div>
            )
          }

          const Icon = item.icon

          const active =
            pathname === item.href ||
            (item.href !== '/dashboard' &&
              pathname.startsWith(`${item.href}/`))

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? translate(item.label) : undefined}
              aria-label={translate(item.label)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex min-h-10 items-center gap-3 overflow-hidden rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900',
                active
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-400'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
                collapsed && 'justify-center px-2'
              )}
            >
              {active && (
                <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-primary-600 dark:bg-primary-400" />
              )}

              <Icon
                className={cn(
                  'h-[18px] w-[18px] flex-shrink-0 transition-colors duration-200',
                  active
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                )}
              />

              {!collapsed && (
                <span className="min-w-0 flex-1 truncate">
                  {translate(item.label)}
                </span>
              )}

              {!collapsed && active && (
                <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary-600 dark:bg-primary-400" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Current User */}
      {displayUser && (
        <div
          key={displayUser.id}
          className="flex-shrink-0 border-t border-slate-100 p-2 dark:border-slate-800"
        >
          <Link
            href="/dashboard/profile"
            title={collapsed ? displayUser.name : undefined}
            aria-label={translate('View profile: {name}').replace('{name}', displayUser.name)}
            className={cn(
              'group flex min-w-0 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-slate-800',
              collapsed && 'justify-center'
            )}
          >
            <ProfileAvatar
              src={displayUser.avatarUrl}
              name={displayUser.name}
              size={36}
            />

            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                  {displayUser.name}
                </p>

                <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                  {displayUser.email}
                </p>
              </div>
            )}

            {!collapsed && (
              <Settings className="h-4 w-4 flex-shrink-0 text-slate-300 transition-colors group-hover:text-slate-500 dark:text-slate-600 dark:group-hover:text-slate-300" />
            )}
          </Link>
        </div>
      )}

      {/* Bottom Actions */}
      <div className="flex-shrink-0 space-y-1 border-t border-slate-100 p-2 dark:border-slate-800">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          title={collapsed ? translate('Sign Out') : undefined}
          aria-label={translate('Sign Out')}
          className={cn(
            'flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-red-500 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-500/10',
            collapsed && 'justify-center px-2'
          )}
        >
          {isSigningOut ? (
            <Loader2 className="h-[18px] w-[18px] flex-shrink-0 animate-spin" />
          ) : (
            <LogOut className="h-[18px] w-[18px] flex-shrink-0" />
          )}

          {!collapsed && (
            <span>
              {translate(isSigningOut ? 'Signing out...' : 'Sign Out')}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            setCollapsed((previous) => !previous)
          }
          aria-label={
            collapsed ? translate('Expand sidebar') : translate('Collapse sidebar')
          }
          aria-expanded={!collapsed}
          title={
            collapsed ? translate('Expand sidebar') : translate('Collapse sidebar')
          }
          className={cn(
            'flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-[12px] font-medium text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200',
            collapsed && 'justify-center px-2'
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-[18px] w-[18px] flex-shrink-0" />
          ) : (
            <>
              <ChevronLeft className="h-[18px] w-[18px] flex-shrink-0" />
              <span>{translate('Collapse sidebar')}</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
