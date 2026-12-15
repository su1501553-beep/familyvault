

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextResponse } from 'next/server'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

function isUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  )
}

export async function GET() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const account = await prisma.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        twoFactorEnabled: true,
        twoFactorEnabledAt: true,
      },
    })

    if (!account) {
      return NextResponse.json(
        {
          success: false,
          error: 'User not found.',
        },
        { status: 404 }
      )
    }

    const recoveryCodesRemaining =
      account.twoFactorEnabled
        ? await prisma.twoFactorRecoveryCode.count({
            where: {
              userId: user.id,
              usedAt: null,
            },
          })
        : 0

    return NextResponse.json({
      success: true,
      twoFactorEnabled: account.twoFactorEnabled,
      twoFactorEnabledAt:
        account.twoFactorEnabledAt?.toISOString() ?? null,
      recoveryCodesRemaining,
    })
  } catch (error) {
    if (isUnauthorized(error)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required.',
        },
        { status: 401 }
      )
    }

    console.error('[Two-factor status]', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Unable to load two-factor settings.',
      },
      { status: 500 }
    )
  }
}
