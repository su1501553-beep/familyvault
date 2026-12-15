import Link from 'next/link'
import Image from 'next/image'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import TranslatedText from '@/components/providers/TranslatedText'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-navy-50 dark:from-navy-950 dark:via-slate-900 dark:to-slate-900 flex flex-col">
      {/* Auth Header */}
      <header className="px-6 py-4">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="relative w-9 h-9">
            <Image src="/images/family-logo.webp" alt="FamilyVault" fill className="object-contain" />
          </div>
          <span className="text-lg font-bold text-navy-900 dark:text-white">FamilyVault</span>
        </Link>
      </header>
      {/* Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        {children}
      </main>
      {/* Auth Footer */}
      <footer className="text-center py-4 text-xs text-muted">
        <span>© {new Date().getFullYear()} FamilyVault · </span>
        <Link href="/privacy" className="hover:underline text-primary-600 dark:text-primary-400"><TranslatedText text="Privacy" /></Link>
        <span> · </span>
        <Link href="/terms" className="hover:underline text-primary-600 dark:text-primary-400"><TranslatedText text="Terms" /></Link>
      </footer>
    </div>
  )
}
