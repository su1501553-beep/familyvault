
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    // Verify administrator access.
    await requireAdmin()

    // Retrieve dashboard statistics.
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      verifiedUsers,
      totalFiles,
      storageAgg,
      recentUsers,
      openInquiries,
    ] = await Promise.all([
      // Total registered users.
      prisma.user.count(),

      // Active users.
      prisma.user.count({
        where: {
          isActive: true,
        },
      }),

      // Suspended users.
      prisma.user.count({
        where: {
          isActive: false,
        },
      }),

      // Email-verified users.
      prisma.user.count({
        where: {
          emailVerified: {
            not: null,
          },
        },
      }),

      // Active files.
      prisma.file.count({
        where: {
          status: 'ACTIVE',
        },
      }),

      // Total storage used by active files.
      prisma.file.aggregate({
        where: {
          status: 'ACTIVE',
        },
        _sum: {
          size: true,
        },
      }),

      // Latest 10 registered users.
      prisma.user.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        take: 10,
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          role: true,
          isActive: true,
          emailVerified: true,
        },
      }),

      // Open contact inquiries.
      prisma.contactInquiry.count({
        where: {
          status: 'OPEN',
        },
      }),
    ])

    // Convert Prisma BigInt to a JSON-compatible number.
    const totalStorageUsed = Number(
      storageAgg._sum.size ?? 0
    )

    if (!Number.isSafeInteger(totalStorageUsed) || totalStorageUsed < 0) {
      throw new Error('Invalid storage total returned by database.')
    }

    // Return dashboard data.
    return NextResponse.json(
      {
        success: true,

        totalUsers,
        activeUsers,
        suspendedUsers,
        verifiedUsers,

        unverifiedUsers: totalUsers - verifiedUsers,

        totalFiles,
        totalStorageUsed,

        recentUsers: recentUsers.map((user) => ({
          ...user,
          createdAt: user.createdAt.toISOString(),
          emailVerified: user.emailVerified
            ? user.emailVerified.toISOString()
            : null,
        })),

        openInquiries,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    )
  } catch (error) {
    // Authentication errors.
    if (error instanceof Error) {
      if (error.message === 'UNAUTHORIZED') {
        return NextResponse.json(
          {
            success: false,
            error: 'Authentication required. Please sign in again.',
          },
          { status: 401 }
        )
      }

      if (error.message === 'FORBIDDEN') {
        return NextResponse.json(
          {
            success: false,
            error: 'Admin access required.',
          },
          { status: 403 }
        )
      }
    }

    // Log the actual server-side error.
    console.error('[ADMIN STATS API ERROR]', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Unable to retrieve dashboard statistics. Check the server logs.',
      },
      { status: 500 }
    )
  }
}
