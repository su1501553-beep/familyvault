

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import {
  decryptTwoFactorSecret,
  hashRecoveryCode,
  verifyRecoveryCodeHash,
} from '@/lib/two-factor-crypto'
import { verifyTwoFactorCode } from '@/lib/two-factor'

export const runtime = 'nodejs'

function isUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  )
}

export async function POST(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid JSON request body.',
        },
        { status: 400 }
      )
    }

    const code =
      typeof body === 'object' &&
      body !== null &&
      'code' in body &&
      typeof body.code === 'string'
        ? body.code.trim()
        : ''

    if (!code || code.length > 50) {
      return NextResponse.json(
        {
          success: false,
          error: 'Enter your authenticator or recovery code.',
        },
        { status: 400 }
      )
    }

    const account = await prisma.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        id: true,
        twoFactorEnabled: true,
        twoFactorSecretEncrypted: true,
      },
    })

    if (!account || !account.twoFactorEnabled) {
      return NextResponse.json(
        {
          success: false,
          error: 'Two-factor authentication is not enabled.',
        },
        { status: 400 }
      )
    }

    if (!account.twoFactorSecretEncrypted) {
      return NextResponse.json(
        {
          success: false,
          error: 'Your authenticator configuration is unavailable.',
        },
        { status: 400 }
      )
    }

    const isAuthenticatorCode = /^\d{6}$/.test(code)

    let recoveryCodeId: string | null = null

    if (isAuthenticatorCode) {
      const secret = decryptTwoFactorSecret(
        account.twoFactorSecretEncrypted
      )

      const valid = await verifyTwoFactorCode(
        secret,
        code
      )

      if (!valid) {
        return NextResponse.json(
          {
            success: false,
            error: 'Incorrect authenticator code.',
          },
          { status: 400 }
        )
      }
    } else {
      const normalizedHash = hashRecoveryCode(code)

      const unusedCodes =
        await prisma.twoFactorRecoveryCode.findMany({
          where: {
            userId: user.id,
            usedAt: null,
          },
          select: {
            id: true,
            codeHash: true,
          },
        })

      const matchingCode = unusedCodes.find(item =>
        verifyRecoveryCodeHash(code, item.codeHash)
      )

      if (!matchingCode) {
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid or already used recovery code.',
          },
          { status: 400 }
        )
      }

      recoveryCodeId = matchingCode.id

      // Keep the hash calculation explicit so the supplied
      // recovery code is normalized consistently.
      void normalizedHash
    }

    await prisma.$transaction(async tx => {
      if (recoveryCodeId) {
        const consumed =
          await tx.twoFactorRecoveryCode.updateMany({
            where: {
              id: recoveryCodeId,
              userId: user.id,
              usedAt: null,
            },
            data: {
              usedAt: new Date(),
            },
          })

        if (consumed.count !== 1) {
          throw new Error('RECOVERY_CODE_ALREADY_USED')
        }
      }

      const disabled = await tx.user.updateMany({
        where: {
          id: user.id,
          twoFactorEnabled: true,
        },
        data: {
          twoFactorEnabled: false,
          twoFactorSecretEncrypted: null,
          twoFactorPendingSecretEncrypted: null,
          twoFactorEnabledAt: null,
        },
      })

      if (disabled.count !== 1) {
        throw new Error('TWO_FACTOR_DISABLE_CONFLICT')
      }

      await tx.twoFactorRecoveryCode.deleteMany({
        where: {
          userId: user.id,
        },
      })

      await tx.twoFactorLoginChallenge.deleteMany({
        where: {
          userId: user.id,
        },
      })
    })

    return NextResponse.json({
      success: true,
      message: 'Two-factor authentication has been disabled.',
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

    if (
      error instanceof Error &&
      error.message === 'RECOVERY_CODE_ALREADY_USED'
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'That recovery code has already been used.',
        },
        { status: 409 }
      )
    }

    if (
      error instanceof Error &&
      error.message === 'TWO_FACTOR_DISABLE_CONFLICT'
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Your two-factor settings have changed. Refresh and try again.',
        },
        { status: 409 }
      )
    }

    console.error('[Two-factor disable]', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Unable to disable two-factor authentication.',
      },
      { status: 500 }
    )
  }
}
