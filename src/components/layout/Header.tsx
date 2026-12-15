'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
  Menu, X, Sun, Moon, Monitor, ChevronDown, Shield
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useLanguage } from '@/components/providers/LanguageProvider'
import TranslatedText from '../providers/TranslatedText'
const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Features', href: '/features' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
]

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()
  const { language, setLanguage, translate } = useLanguage()
  useEffect(() => {
    setMounted(true)
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const ThemeIcon = () => {
    if (!mounted) return <Monitor className="h-4 w-4" />
    if (theme === 'light') return <Sun className="h-4 w-4" />
    if (theme === 'dark') return <Moon className="h-4 w-4" />
    return <Monitor className="h-4 w-4" />
  }

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-sm border-b border-gray-100 dark:border-slate-800'
          : 'bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm'
      )}
    >
      <div className="container-custom">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-10 h-10 md:w-12 md:h-12 flex-shrink-0">
              <Image
                src="/images/family-logo.webp"
                alt={translate('FamilyVault Logo')}
                fill
                className="object-contain"
                priority
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-lg md:text-xl font-bold text-navy-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                FamilyVault
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium tracking-wide hidden sm:block">
                <TranslatedText text="Your Family&apos;s Digital Home" />
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                  pathname === link.href
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400'
                )}
              >
                <TranslatedText text={link.label} />
              </Link>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
           {/* Language Selector */}
<select
  value={language}
  onChange={(event) =>
    setLanguage(event.target.value as 'en' | 'am')
  }
  aria-label={translate('Select language')}
  className="rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none"
>
  <option value="en">🇬🇧 English</option>
  <option value="am">🇪🇹 አማርኛ</option>
</select>
            {/* Theme Toggle */}
            <div className="relative">
              <button
                onClick={() => setThemeOpen(!themeOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-medium"
                aria-label={translate('Toggle theme')}
              >
                <ThemeIcon />
                <ChevronDown className="h-3 w-3" />
              </button>
              {themeOpen && (
                <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700 py-1 z-50">
                  {[
                    { value: 'light', label: 'Light', icon: Sun },
                    { value: 'dark', label: 'Dark', icon: Moon },
                    { value: 'system', label: 'System', icon: Monitor },
                  ].map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      onClick={() => { setTheme(value); setThemeOpen(false) }}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-colors',
                        theme === value
                          ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {translate(label)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/signin"
              className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
              <TranslatedText text="Sign In" />
            </Link>
            <Link
              href="/register"
              className="btn-primary text-sm py-2.5 px-5"
            >
              <Shield className="h-4 w-4" />
              <TranslatedText text="Get Started Free" />
            </Link>
          </div>

          {/* Mobile Right */}
          <div className="flex md:hidden items-center gap-2">
            {mounted && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label={translate('Toggle dark mode')}
              >
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
            )}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={translate('Toggle menu')}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 animate-fade-in">
          <div className="container-custom py-4 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'block px-4 py-3 rounded-xl text-sm font-medium transition-all',
                  pathname === link.href
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                )}
              >
                <TranslatedText text={link.label} />
              </Link>
            ))}
            <div className="px-4 py-3">
  <label className="block mb-2 text-sm font-medium text-slate-600 dark:text-slate-300">
    Language / ቋንቋ
  </label>

  <select
    value={language}
    onChange={(event) =>
      setLanguage(event.target.value as 'en' | 'am')
    }
    className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200"
  >
    <option value="en">🇬🇧 English</option>
    <option value="am">🇪🇹 አማርኛ</option>
  </select>
</div>
            <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-col gap-2">
              <Link
                href="/signin"
                className="btn-outline w-full justify-center text-sm py-2.5"
              >
               <TranslatedText text="Sign In" />
              </Link>
              <Link
                href="/register"
                className="btn-primary w-full justify-center text-sm py-2.5"
              >
                <Shield className="h-4 w-4" />
                <TranslatedText text="Get Started Free" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Backdrop for theme dropdown */}
      {themeOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setThemeOpen(false)}
        />
      )}
    </header>
  )
}
