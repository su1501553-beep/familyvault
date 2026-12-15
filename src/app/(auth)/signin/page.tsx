
'use client'

import { Suspense } from 'react'
import SignInForm from '@/components/auth/SignInForm'
import TranslatedText from '@/components/providers/TranslatedText'

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-md card">
          <TranslatedText text="Loading sign in..." />
        </div>
      }
    >
      <SignInForm portal="user" />
    </Suspense>
  )
}
