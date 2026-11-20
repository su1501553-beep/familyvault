
'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import SignInForm from '@/components/auth/SignInForm'

export default function AdminSignInPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      {/* Top navigation */}
      <header className="w-full px-6 py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-3"
          aria-label="FamilyVault home"
        >
<Image
  src="/images/family-logo.webp"
  alt="FamilyVault Logo"
  width={44}
  height={44}
  className="h-11 w-11 shrink-0 object-contain"
  priority
/>

          <span className="text-xl font-bold text-slate-900 dark:text-white">
            FamilyVault
          </span>
        </Link>
      </header>

      {/* Admin sign-in form */}
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <Suspense
          fallback={
            <div className="card w-full max-w-md">
              Loading administrator sign in...
            </div>
          }
        >
          <SignInForm portal="admin" />
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="w-full px-6 py-6 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          © 2026 FamilyVault
          <span className="mx-2">·</span>
          <Link href="/privacy" className="hover:underline">
            Privacy
          </Link>
          <span className="mx-2">·</span>
          <Link href="/terms" className="hover:underline">
            Terms
          </Link>
        </p>
      </footer>
    </div>
  )
}
