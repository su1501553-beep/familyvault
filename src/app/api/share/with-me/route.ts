
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    // Find families where the current user is the owner or a member.
    const families = await prisma.family.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          {
            members: {
              some: { userId: user.id },
            },
          },
        ],
      },
      select: {
        id: true,
      },
    })

    const familyIds = families.map((family) => family.id)

    if (familyIds.length === 0) {
      return NextResponse.json({ shares: [] })
    }

    // Find shares created by other users in those families.
    const shares = await prisma.share.findMany({
      where: {
        familyId: { in: familyIds },
        createdBy: { not: user.id },
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
        family: {
          select: {
            id: true,
            name: true,
          },
        },
        file: {
          select: {
            id: true,
            name: true,
            originalName: true,
            mimeType: true,
            size: true,
            status: true,
          },
        },
        folder: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    const result = shares.map((share) => ({
      id: share.id,
      permission: share.permission,
      createdAt: share.createdAt,
      expiresAt: share.expiresAt,
      creator: share.creator,
      family: share.family,
      file: share.file
        ? {
            ...share.file,
            size: share.file.size.toString(),
          }
        : null,
      folder: share.folder,
    }))

    return NextResponse.json({ shares: result })
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    console.error('Shared with Me API error:', error)

    return NextResponse.json(
      { error: 'Unable to load shared items' },
      { status: 500 }
    )
  }
}
