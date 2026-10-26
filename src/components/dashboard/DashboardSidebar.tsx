'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, FolderOpen, Clock, Star, Share2, Users,
  FileText, Image as ImageIcon, Video, Music, Archive,
  Trash2, HardDrive, Bell, User, Settings, HelpCircle,
  LogOut, ChevronLeft, ChevronRight, Upload
} from 'lucide-react'
import { cn } from '../../lib/utils'

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Files', href: '/dashboard/files', icon: FileText },
  { label: 'My Folders', href: '/dashboard/folders', icon: FolderOpen },
  { label: 'Recent', href: '/dashboard/recent', icon: Clock },
  { label: 'Favorites', href: '/dashboard/favorites', icon: Star },
  { label: 'Shared with Me', href: '/dashboard/shared-with-me', icon: Share2 },
  { label: 'Shared by Me', href: '/dashboard/shared-by-me', icon: Share2 },
  { label: 'Family Space', href: '/dashboard/family', icon: Users },
  { divider: true, label: 'Media' },
  { label: 'Documents', href: '/dashboard/documents', icon: FileText },
  { label: 'Images', href: '/dashboard/images', icon: ImageIcon },
  { label: 'Videos', href: '/dashboard/videos', icon: Video },
  { label: 'Music & Audio', href: '/dashboard/music', icon: Music },
  { label: 'Archives', href: '/dashboard/archives', icon: Archive },
  { divider: true, label: 'Account' },
  { label: 'Trash', href: '/dashboard/trash', icon: Trash2 },
  { label: 'Storage', href: '/dashboard/storage', icon: HardDrive },
  { label: 'Notifications', href: '/dashboard/notifications', icon: Bell },
  { label: 'Profile', href: '/dashboard/profile', icon: User },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
  { label: 'Help & Support', href: '/help', icon: HelpCircle },
]

export default function DashboardSidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()

  return (
    <aside className={cn(
      'hidden md:flex flex-col bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transition-all duration-300 z-30',
      collapsed ? 'w-16' : 'w-60'
    )}>
      {/* Logo */}
      <div className={cn('flex items-center gap-2.5 p-4 border-b border-slate-100 dark:border-slate-700', collapsed && 'justify-center px-2')}>
        <div className="relative w-8 h-8 flex-shrink-0">
          <Image src="/images/family-logo.webp" alt="FamilyVault" fill className="object-contain" />
        </div>
        {!collapsed && <span className="font-bold text-slate-900 dark:text-white text-sm">FamilyVault</span>}
      </div>

      {/* Upload Button */}
      <div className={cn('p-3', collapsed && 'px-2')}>
        <Link href="/dashboard/files?upload=true"
          className={cn('flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl px-3 py-2.5 text-sm font-medium transition-colors', collapsed && 'justify-center px-2')}>
          <Upload className="h-4 w-4 flex-shrink-0" />
          {!collapsed && 'Upload Files'}
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2">
        {navItems.map((item, i) => {
          if ('divider' in item && item.divider) {
            return !collapsed ? (
              <div key={i} className="px-3 pt-4 pb-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{item.label}</span>
              </div>
            ) : <div key={i} className="my-2 border-t border-slate-100 dark:border-slate-700" />
          }
          if (!item.href) return null
          const Icon = item.icon!
          const active = pathname === item.href
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors group',
                active ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-medium'
                       : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-white',
                collapsed && 'justify-center px-2'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={cn('h-4 w-4 flex-shrink-0', active ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300')} />
              {!collapsed && item.label}
            </Link>
          )
        })}
      </nav>

      {/* Sign Out + Collapse */}
      <div className="p-2 border-t border-slate-100 dark:border-slate-700 space-y-1">
        <button
          onClick={async () => { await fetch('/api/auth/signout', { method: 'POST' }); window.location.href = '/' }}
          className={cn('w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors', collapsed && 'justify-center px-2')}
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          {!collapsed && 'Sign Out'}
        </button>
        <button onClick={() => setCollapsed(!collapsed)}
          className={cn('w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors', collapsed && 'justify-center')}>
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /><span>Collapse</span></>}
        </button>
      </div>
    </aside>
  )
}
