'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Search, Settings, UserRound } from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'

export default function MobileBottomNav({ admin = false }: { admin?: boolean }) {
  const pathname = usePathname()
  const { translate } = useLanguage()
  const items = admin
    ? [
        { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
        { label: 'Search', href: '/admin/users', icon: Search },
        { label: 'Settings', href: '/admin/settings', icon: Settings },
        { label: 'Profile', href: '/dashboard/profile', icon: UserRound },
      ]
    : [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Search', href: '/dashboard/files', icon: Search },
        { label: 'Settings', href: '/dashboard/settings', icon: Settings },
        { label: 'Profile', href: '/dashboard/profile', icon: UserRound },
      ]

  return (
    <nav aria-label={translate('Mobile navigation')} className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto grid min-h-16 max-w-lg grid-cols-4">
        {items.map(({ label, href, icon: Icon }) => {
          const active = href === (admin ? '/admin' : '/dashboard')
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link key={`${label}-${href}`} href={href} aria-label={translate(label)} aria-current={active ? 'page' : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 ${active ? 'text-primary-700 dark:text-primary-400' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}>
              <Icon aria-hidden="true" className="h-5 w-5" />
              <span>{translate(label)}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
