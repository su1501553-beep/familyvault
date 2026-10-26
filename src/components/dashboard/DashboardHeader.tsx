'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Bell, Search, User, Menu, Sun, Moon } from 'lucide-react'
import { useTheme } from 'next-themes'

export default function DashboardHeader() {
  const [search, setSearch] = useState('')
  const { theme, setTheme } = useTheme()

  return (
    <header className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center gap-4 px-4 md:px-6 sticky top-0 z-20">
      {/* Mobile menu */}
      <button className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700">
        <Menu className="h-5 w-5" />
      </button>

      {/* Search */}
      <div className="flex-1 max-w-md relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="search"
          placeholder="Search files..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <Link href="/dashboard/notifications" className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </Link>

        {/* Profile */}
        <Link href="/dashboard/profile"
          className="w-8 h-8 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center text-white font-bold text-xs hover:opacity-90 transition-opacity">
          <User className="h-4 w-4" />
        </Link>
      </div>
    </header>
  )
}
