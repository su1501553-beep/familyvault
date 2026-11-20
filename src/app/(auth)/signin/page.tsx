
'use client'

import { Suspense } from 'react'
import SignInForm from '@/components/auth/SignInForm'

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-md card">
          Loading sign in...
        </div>
      }
    >
      <SignInForm portal="user" />
    </Suspense>
  )
}
