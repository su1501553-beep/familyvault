
import TranslatedText from '@/components/providers/TranslatedText'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldX, Home, LogIn } from 'lucide-react'

export const metadata: Metadata = { title: 'Unauthorized Access' }

export default function UnauthorizedPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="space-y-6 max-w-md">
        <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto">
          <ShieldX className="h-10 w-10 text-red-500" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            <TranslatedText text="Access Denied" />
          </h1>
          <p className="text-muted">
            <TranslatedText text="You don&apos;t have permission to access this page. Please sign in with an authorized account." />
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/signin" className="btn-primary">
            <LogIn className="h-4 w-4" />
            <TranslatedText text="Sign In" />
          </Link>
          <Link href="/" className="btn-secondary">
            <Home className="h-4 w-4" />
            <TranslatedText text="Go Home" />
          </Link>
        </div>
      </div>
    </div>
  )
}
