

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import {
  decryptTwoFactorSecret,
  generateRecoveryCode,
  hashRecoveryCode,
} from '@/lib/two-factor-crypto'
import { verifyTwoFactorCode } from '@/lib/two-factor'

export const runtime = 'nodejs'

function isUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  )
}

const MAX_RECOVERY_CODES = 10

/**
 * POST /api/profile/two-factor/verify
 *
 * Verifies the first authenticator code, enables 2FA,
 * and creates one-time recovery codes.
 */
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

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Enter a valid six-digit authenticator code.',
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
        twoFactorPendingSecretEncrypted: true,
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

    if (account.twoFactorEnabled) {
      return NextResponse.json(
        {
          success: false,
          error: 'Two-factor authentication is already enabled.',
        },
        { status: 409 }
      )
    }

    if (!account.twoFactorPendingSecretEncrypted) {
      return NextResponse.json(
        {
          success: false,
          error: 'Please start the authenticator setup first.',
        },
        { status: 400 }
      )
    }

    const secret = decryptTwoFactorSecret(
      account.twoFactorPendingSecretEncrypted
    )

    const isValid = await verifyTwoFactorCode(
      secret,
      code
    )

    if (!isValid) {
      return NextResponse.json(
        {
          success: false,
          error: 'Incorrect authenticator code. Please try again.',
        },
        { status: 400 }
      )
    }

    // Generate recovery codes. Only their hashes are stored.
    const recoveryCodes = Array.from(
      { length: MAX_RECOVERY_CODES },
      () => generateRecoveryCode()
    )

    const recoveryCodeHashes = recoveryCodes.map(
      code => hashRecoveryCode(code)
    )

    await prisma.$transaction(async tx => {
      const result = await tx.user.updateMany({
        where: {
          id: user.id,
          twoFactorEnabled: false,
          twoFactorPendingSecretEncrypted:
            account.twoFactorPendingSecretEncrypted,
        },
        data: {
          twoFactorEnabled: true,
          twoFactorSecretEncrypted:
            account.twoFactorPendingSecretEncrypted,
          twoFactorPendingSecretEncrypted: null,
          twoFactorEnabledAt: new Date(),
        },
      })

      if (result.count !== 1) {
        throw new Error('TWO_FACTOR_SETUP_CONFLICT')
      }

      await tx.twoFactorRecoveryCode.deleteMany({
        where: {
          userId: user.id,
        },
      })

      await tx.twoFactorRecoveryCode.createMany({
        data: recoveryCodeHashes.map(codeHash => ({
          userId: user.id,
          codeHash,
        })),
      })
    })

    return NextResponse.json({
      success: true,
      recoveryCodes,
      message:
        'Two-factor authentication enabled successfully. Save your recovery codes somewhere safe.',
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
      error.message === 'TWO_FACTOR_SETUP_CONFLICT'
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Your setup has changed. Please start again.',
        },
        { status: 409 }
      )
    }

    console.error('[Two-factor verification]', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Unable to verify two-factor authentication.',
      },
      { status: 500 }
    )
  }
}
