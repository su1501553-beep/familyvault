

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const { id } = await params

    if (!id) {
      return jsonError('File ID is required.', 400)
    }

    // Only the original owner can restore their file.
    const result = await prisma.file.updateMany({
where: {
  id,
  userId: user.id,
  status: 'TRASHED',
  uploadCompletedAt: { not: null },
},
data: {
  status: 'ACTIVE',
  trashedAt: null,
  deletionStartedAt: null,
},
    })

    if (result.count === 0) {
      const file = await prisma.file.findFirst({
        where: {
          id,
          userId: user.id,
        },
        select: {
          id: true,
          status: true,
        },
      })

      if (!file) {
        return jsonError('File not found.', 404)
      }

      return jsonError('File is not in trash.', 400)
    }

    return NextResponse.json({
      success: true,
      message: 'File restored successfully.',
    })
  } catch (err) {
    if (
      err instanceof Error &&
      err.message === 'UNAUTHORIZED'
    ) {
      return jsonError('Authentication required.', 401)
    }

    console.error('[file restore]', err)

    return jsonError('Internal server error.', 500)
  }
}
