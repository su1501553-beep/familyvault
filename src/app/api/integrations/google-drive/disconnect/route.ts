

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    // Require a same-origin browser request.
    const origin = request.headers.get('origin')

    if (!origin || origin !== request.nextUrl.origin) {
      return NextResponse.json(
        { error: 'Invalid request origin' },
        { status: 403 }
      )
    }

    await prisma.googleDriveConnection.deleteMany({
      where: {
        userId: user.id,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Google Drive disconnected successfully.',
    })
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    console.error('[Google Drive disconnect]', error)

    return NextResponse.json(
      { error: 'Could not disconnect Google Drive' },
      { status: 500 }
    )
  }
}
