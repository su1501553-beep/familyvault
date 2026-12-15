import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function isMaintenanceMode(): Promise<boolean> {
  const settings = await prisma.siteSettings.findFirst({
    select: { maintenanceMode: true },
  })

  return settings?.maintenanceMode ?? false
}

export async function getMaintenanceApiResponse(): Promise<NextResponse | null> {
  if (!(await isMaintenanceMode())) {
    return null
  }

  const user = await getCurrentUser()

  if (
    user?.role === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN'
  ) {
    return null
  }

  return NextResponse.json(
    {
      error: 'MAINTENANCE_MODE',
      message: 'FamilyVault is temporarily unavailable while maintenance is in progress.',
    },
    {
      status: 503,
      headers: {
        'Retry-After': '300',
        'Cache-Control': 'no-store',
      },
    }
  )
}