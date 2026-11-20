
import { redirect } from 'next/navigation'
import { getCurrentUser, requireAdmin } from '@/lib/auth'
import DashboardShell from '@/components/dashboard/DashboardShell'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  try {
    await requireAdmin()
  } catch {
    redirect('/admin/signin')
  }

  const user = await getCurrentUser()

  if (!user) {
    redirect('/admin/signin')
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
