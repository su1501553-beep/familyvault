import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    await requireAdmin()

    const [
      totalUsers, activeUsers, suspendedUsers, verifiedUsers,
      totalFiles, recentUsers, openInquiries,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isActive: false } }),
      prisma.user.count({ where: { emailVerified: { not: null } } }),
      prisma.file.count({ where: { status: 'ACTIVE' } }),
      prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, name: true, email: true, createdAt: true, role: true, isActive: true, emailVerified: true } }),
      prisma.contactInquiry.count({ where: { status: 'OPEN' } }),
    ])

    const storageAgg = await prisma.user.aggregate({ _sum: { storageUsed: true } })
    const totalStorageUsed = Number(storageAgg._sum.storageUsed ?? 0)

    return NextResponse.json({
      totalUsers, activeUsers, suspendedUsers, verifiedUsers,
      unverifiedUsers: totalUsers - verifiedUsers,
      totalFiles, totalStorageUsed, recentUsers, openInquiries,
    })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (err.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    console.error('[admin stats]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
