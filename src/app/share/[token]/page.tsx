
import type { Metadata } from 'next'
import PublicShareClient from './PublicShareClient'

export const metadata: Metadata = {
  title: 'Shared Files | FamilyVault',
  description: 'View files shared securely through FamilyVault.',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function PublicSharePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  return <PublicShareClient token={token} />
}
