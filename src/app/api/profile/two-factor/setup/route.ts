
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextResponse } from 'next/server'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { encryptTwoFactorSecret } from '@/lib/two-factor-crypto'
import { createTwoFactorSetup } from '@/lib/two-factor'

export const runtime = 'nodejs'

function isUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  )
}

/**
 * POST /api/profile/two-factor/setup
 *
 * Generates an authenticator QR code and manual setup key.
 * The secret is encrypted before being temporarily stored.
 * It becomes active only after successful verification.
 */
export async function POST() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const existingUser = await prisma.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        id: true,
        email: true,
        twoFactorEnabled: true,
      },
    })

    if (!existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: 'User not found.',
        },
        { status: 404 }
      )
    }

    if (existingUser.twoFactorEnabled) {
      return NextResponse.json(
        {
          success: false,
          error: 'Two-factor authentication is already enabled.',
        },
        { status: 409 }
      )
    }

    // Generate a new secret for this setup attempt.
    const setup = await createTwoFactorSetup(
      existingUser.email
    )

    // Encrypt the secret before storing it.
    const encryptedSecret = encryptTwoFactorSecret(
      setup.secret
    )

    // Store it as pending. It is not active until verified.
    await prisma.user.update({
      where: {
        id: existingUser.id,
      },
      data: {
        twoFactorPendingSecretEncrypted: encryptedSecret,
      },
    })

    return NextResponse.json(
      {
        success: true,
        qrCodeDataUrl: setup.qrCodeDataUrl,
        manualEntryKey: setup.secret,
        message:
          'Scan the QR code or enter the setup key manually in your authenticator app.',
      },
      { status: 200 }
    )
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

    console.error('[Two-factor setup]', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Unable to start two-factor authentication setup.',
      },
      { status: 500 }
    )
  }
}
