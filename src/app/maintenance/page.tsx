
import Image from 'next/image'
import TranslatedText from '@/components/providers/TranslatedText'
import type { Metadata } from 'next'
import { Settings, Clock, Mail } from 'lucide-react'

export const metadata: Metadata = { title: 'Maintenance' }

export default function MaintenancePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950">
      <header className="px-6 py-5 border-b border-slate-200 dark:border-slate-800">
        <div className="container-custom flex items-center gap-3">
          <Image
            src="/images/family-logo.webp"
            alt="FamilyVault"
            width={40}
            height={40}
            className="object-contain"
          />
          <span className="text-xl font-bold text-slate-900 dark:text-white">
            <TranslatedText text="FamilyVault" />
          </span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center">
        <div className="space-y-6 max-w-md">
          <div
            className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto animate-spin"
            style={{ animationDuration: '4s' }}
          >
            <Settings className="h-10 w-10 text-yellow-500" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              <TranslatedText text="Under Maintenance" />
            </h1>
            <p className="text-muted">
              <TranslatedText text="FamilyVault is currently undergoing scheduled maintenance. We&apos;ll be back shortly." />
            </p>
          </div>

          <div className="card bg-slate-50 dark:bg-slate-800 text-left space-y-2">
            <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <Clock className="h-4 w-4 text-primary-500" />
              <span><TranslatedText text="Expected duration: A few minutes" /></span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <Mail className="h-4 w-4 text-primary-500" />
              <a href="mailto:mgewado@gmail.com" className="hover:underline text-primary-600 dark:text-primary-400">
                mgewado@gmail.com
              </a>
            </div>
          </div>

          <p className="text-xs text-muted">
            <TranslatedText text="Thank you for your patience." />
          </p>
        </div>
      </main>

      <footer className="bg-slate-900 dark:bg-slate-950 border-t border-slate-800 text-slate-400">
        <div className="container-custom py-5 text-center">
          <p className="text-xs">
          © {new Date().getFullYear()} FamilyVault.{' '}
            <TranslatedText text="All rights reserved." />
          </p>
        </div>
      </footer>
    </div>
  )
}
