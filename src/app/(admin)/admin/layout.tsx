import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import DashboardShell from '@/components/dashboard/DashboardShell'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/admin/signin')
  }

  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    redirect('/unauthorized')
  }

  return (
    <DashboardShell
      admin
      user={{
        id: user.id,
        name: user.name || 'Administrator',
        email: user.email,
        avatarUrl: user.avatarUrl ?? null,
        role: user.role,
      }}
    >
      {children}
    </DashboardShell>
  )
}