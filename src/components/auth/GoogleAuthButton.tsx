'use client'

import TranslatedText from '@/components/providers/TranslatedText'

interface GoogleAuthButtonProps {
  flow: 'signin' | 'signup'
  portal?: 'user' | 'admin'
  invitationToken?: string
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void
}

export default function GoogleAuthButton({
  flow,
  portal = 'user',
  invitationToken,
  onClick,
}: GoogleAuthButtonProps) {
  const query = new URLSearchParams({ flow, portal })
  if (invitationToken) query.set('invitationToken', invitationToken)

  return (
    <a
      href={`/api/auth/google?${query.toString()}`}
      onClick={onClick}
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
    >
      <GoogleMark />
      <TranslatedText text="Continue with Google" />
    </a>
  )
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
      <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9A19.7 19.7 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z" />
    </svg>
  )
}
