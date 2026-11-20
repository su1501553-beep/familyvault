
import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const user = await requireAuth()

    const connection =
      await prisma.googleDriveConnection.findUnique({
        where: { userId: user.id },
        select: {
          googleEmail: true,
          googlePictureUrl: true,
          connectedAt: true,
          scopes: true,
        },
      })

    return NextResponse.json({
      connected: Boolean(connection),
      email: connection?.googleEmail ?? null,
      pictureUrl: connection?.googlePictureUrl ?? null,
      connectedAt: connection?.connectedAt ?? null,
      scopes: connection?.scopes ?? [],
    })
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'UNAUTHORIZED'
    ) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    console.error('[Google Drive status]', error)

    return NextResponse.json(
      { error: 'Could not retrieve connection status' },
      { status: 500 }
    )
  }
}
