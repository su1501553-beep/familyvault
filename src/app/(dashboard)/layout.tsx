
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth'
import { isMaintenanceMode } from '@/lib/maintenance'
import DashboardShell from '@/components/dashboard/DashboardShell'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
const user = await getCurrentUser()

if (!user) {
  redirect('/signin')
}

if (
  await isMaintenanceMode() &&
  user.role !== 'ADMIN' &&
  user.role !== 'SUPER_ADMIN'
) {
  redirect('/maintenance')
}

  if (!user) {
    redirect('/signin')
  }

  return (
    <DashboardShell
      key={user.id}
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: user.role,
      }}
    >
      {children}
    </DashboardShell>
  )
}


