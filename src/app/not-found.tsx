import Link from 'next/link'
import { Home, ArrowLeft, Search } from 'lucide-react'
import TranslatedText from '@/components/providers/TranslatedText'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 flex flex-col items-center justify-center px-4 text-center">
      <div className="space-y-6 max-w-md">
        <div className="text-8xl font-black text-gradient select-none">404</div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2"><TranslatedText text="Page Not Found" /></h1>
         <p className="text-muted"><TranslatedText text="The page you're looking for doesn't exist or has been moved." /></p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/" className="btn-primary">
            <Home className="h-4 w-4" />
            <TranslatedText text="Go Home" />
          </Link>
          <Link href="/help" className="btn-secondary">
            <Search className="h-4 w-4" />
            <TranslatedText text="Help Center" />
          </Link>
        </div>
        <Link href="javascript:history.back()" className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          <TranslatedText text="Go back" />
        </Link>
      </div>
    </div>
  )
}
