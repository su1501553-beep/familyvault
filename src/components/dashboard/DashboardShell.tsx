
'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'

import AdminSidebar from './AdminSidebar'
import DashboardSidebar from './DashboardSidebar'
import AdminHeader from './AdminHeader'
import DashboardHeader from './DashboardHeader'
import FamilyVaultAssistant from './FamilyVaultAssistant'
import MobileBottomNav from './MobileBottomNav'
export interface DashboardUser {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  role: string
}

interface DashboardShellProps {
  children: React.ReactNode
  admin?: boolean
  user?: DashboardUser | null
}

export default function DashboardShell({
  children,
  admin = false,
  user,
}: DashboardShellProps) {
  const { translate } = useLanguage()
  const [menuOpen, setMenuOpen] = useState(false)

  const [currentUser, setCurrentUser] = useState<
    DashboardUser | null | undefined
  >(user)

  const pathname = usePathname()

  // Synchronize user information received from the server.
  useEffect(() => {
    setCurrentUser(user)
  }, [user])

  // Synchronize profile changes across the dashboard.
  useEffect(() => {
    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{
        name?: string
        avatarUrl?: string | null
      }>

      setCurrentUser((current) => {
        if (!current) return current

        return {
          ...current,
          ...(customEvent.detail.name !== undefined && {
            name: customEvent.detail.name,
          }),
          ...(customEvent.detail.avatarUrl !== undefined && {
            avatarUrl: customEvent.detail.avatarUrl,
          }),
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
  }, [])

  // Close mobile navigation after changing pages.
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  // Close mobile navigation with the Escape key.
  useEffect(() => {
    if (!menuOpen) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }
  }, [menuOpen])

  // Prevent background scrolling while the mobile menu is open.
  useEffect(() => {
    if (!menuOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [menuOpen])

  return (
    <div
      className="
        flex h-dvh min-h-0 overflow-hidden
        bg-slate-50 text-slate-900
        dark:bg-slate-950 dark:text-slate-100
      "
    >
      {/* Mobile overlay */}
      <button
        type="button"
        aria-label={translate('Close navigation menu')}
        aria-hidden={!menuOpen}
        tabIndex={menuOpen ? 0 : -1}
        disabled={!menuOpen}
        onClick={() => setMenuOpen(false)}
        className={`
          fixed inset-0 z-40
          bg-slate-950/50 backdrop-blur-[2px]
          transition-opacity duration-300
          md:hidden
          ${
            menuOpen
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          }
        `}
      />

      {/* Sidebar wrapper */}
      <div
        id="dashboard-sidebar"
        role="navigation"
        aria-label={
          translate(admin ? 'Admin navigation' : 'Dashboard navigation')
        }
        className={`
          fixed inset-y-0 left-0 z-50
          h-dvh w-64 max-w-[85vw] shrink-0
          overflow-hidden
          bg-white dark:bg-slate-950
          shadow-xl shadow-slate-950/10
          transition-[transform,visibility] duration-300 ease-in-out
          md:relative md:inset-auto md:z-30
          md:h-full md:w-auto md:max-w-none
          md:translate-x-0 md:shadow-none
          ${
            menuOpen
              ? 'visible translate-x-0'
              : 'invisible -translate-x-full md:visible md:translate-x-0'
          }
        `}
      >
        {/* Mobile close button */}
        <button
          type="button"
          aria-label={translate('Close navigation menu')}
          onClick={() => setMenuOpen(false)}
          className="
            absolute right-2 top-3 z-[60]
            rounded-lg p-2
            text-slate-500 transition-colors
            hover:bg-slate-100 hover:text-slate-900
            focus-visible:outline-none
            focus-visible:ring-2 focus-visible:ring-primary-500
            dark:text-slate-400
            dark:hover:bg-slate-800 dark:hover:text-white
            md:hidden
          "
        >
          <X className="h-5 w-5" />
        </button>

        {admin ? (
          <AdminSidebar user={currentUser} />
        ) : (
          <DashboardSidebar user={currentUser ?? undefined} />
        )}
      </div>

      {/* Main content */}
      <div
        className="
          flex min-h-0 min-w-0 flex-1
          flex-col overflow-hidden
          bg-slate-50 dark:bg-slate-950
        "
      >
        {/* Header */}
        <div
          className="
            relative z-20 shrink-0
            border-b border-slate-200
            bg-white
            dark:border-slate-800
            dark:bg-slate-950
          "
        >
          {admin ? (
            <AdminHeader
              onMenuClick={() => setMenuOpen(true)}
              adminUser={
                currentUser
                  ? {
                      name: currentUser.name,
                      email: currentUser.email,
                      role: currentUser.role,
                      avatarUrl: currentUser.avatarUrl,
                    }
                  : undefined
              }
            />
          ) : (
            <DashboardHeader
              onMenuClick={() => setMenuOpen(true)}
              user={currentUser ?? undefined}
            />
          )}
        </div>

        {/* Page content */}
        <main
          key={pathname}
          id="dashboard-main"
          tabIndex={-1}
          className="
            min-h-0 min-w-0 flex-1
            overflow-x-hidden overflow-y-auto
            bg-slate-50 text-slate-900
            p-4 pb-24 sm:p-5 sm:pb-24 md:p-6 md:pb-6 lg:p-8
            scroll-smooth
            dark:bg-slate-950 dark:text-slate-100
          "
        >
          {children}
        </main>
      </div>

      {currentUser && <MobileBottomNav admin={admin} />}
      {currentUser && <FamilyVaultAssistant />}
    </div>
  )
}
