
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { z } from 'zod'

import { prisma } from '@/lib/db'
import { generateToken } from '@/lib/auth'
import {
  decryptTwoFactorSecret,
  verifyRecoveryCodeHash,
} from '@/lib/two-factor-crypto'
import { verifyTwoFactorCode } from '@/lib/two-factor'

export const runtime = 'nodejs'

const schema = z.object({
  challengeToken: z.string().min(1),
  code: z.string().trim().min(1).max(100),
})

const SESSION_TTL_MS = {
  standard: 7 * 24 * 60 * 60 * 1000,
  remembered: 30 * 24 * 60 * 60 * 1000,
}

const MAX_ATTEMPTS = 5

function hashChallengeToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter your verification code.' },
        { status: 400 }
      )
    }

    const { challengeToken, code } = parsed.data

    const challenge = await prisma.twoFactorLoginChallenge.findUnique({
      where: {
        tokenHash: hashChallengeToken(challengeToken),
      },
      include: {
        user: true,
      },
    })

    if (!challenge || challenge.expiresAt <= new Date()) {
      if (challenge) {
        await prisma.twoFactorLoginChallenge.deleteMany({
          where: { id: challenge.id },
        })
      }

      return NextResponse.json(
        { error: 'Your verification session has expired. Please sign in again.' },
        { status: 401 }
      )
    }

    if (challenge.attempts >= MAX_ATTEMPTS) {
      await prisma.twoFactorLoginChallenge.deleteMany({
        where: { id: challenge.id },
      })

      return NextResponse.json(
        { error: 'Too many incorrect attempts. Please sign in again.' },
        { status: 429 }
      )
    }

    const user = challenge.user

    if (
      !user.isActive ||
      !user.twoFactorEnabled ||
      !user.twoFactorSecretEncrypted
    ) {
      await prisma.twoFactorLoginChallenge.deleteMany({
        where: { id: challenge.id },
      })

      return NextResponse.json(
        { error: 'Two-factor verification is unavailable. Please sign in again.' },
        { status: 401 }
      )
    }

    let verified = false
    let recoveryCodeId: string | null = null

    // First try an authenticator-app code.
    const normalizedCode = code.replace(/\s/g, '')

    if (/^\d{6}$/.test(normalizedCode)) {
      const secret = decryptTwoFactorSecret(
        user.twoFactorSecretEncrypted
      )

      verified = await verifyTwoFactorCode(secret, normalizedCode)
    }

    // If it was not a valid authenticator code, try a recovery code.
    if (!verified) {
      const recoveryCodes = await prisma.twoFactorRecoveryCode.findMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
        select: {
          id: true,
          codeHash: true,
        },
      })

      for (const recoveryCode of recoveryCodes) {
        if (
          await verifyRecoveryCodeHash(code, recoveryCode.codeHash)
        ) {
          verified = true
          recoveryCodeId = recoveryCode.id
          break
        }
      }
    }

    if (!verified) {
      const updated = await prisma.twoFactorLoginChallenge.updateMany({
        where: {
          id: challenge.id,
          attempts: { lt: MAX_ATTEMPTS },
          expiresAt: { gt: new Date() },
        },
        data: {
          attempts: { increment: 1 },
        },
      })

      if (updated.count === 0) {
        await prisma.twoFactorLoginChallenge.deleteMany({
          where: { id: challenge.id },
        })
      }

      return NextResponse.json(
        { error: 'Invalid verification code. Please try again.' },
        { status: 401 }
      )
    }

    const token = generateToken(64)

    const expiresAt = new Date(
      Date.now() +
        (challenge.remember
          ? SESSION_TTL_MS.remembered
          : SESSION_TTL_MS.standard)
    )

    const previousToken = req.cookies.get('session_token')?.value

    const forwardedFor = req.headers.get('x-forwarded-for')
    const ipAddress = forwardedFor
      ?.split(',')[0]
      ?.trim()

    const userAgent = req.headers.get('user-agent')

    try {
      await prisma.$transaction(async (tx) => {
        // Consume a recovery code exactly once.
        if (recoveryCodeId) {
          const consumed = await tx.twoFactorRecoveryCode.updateMany({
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

        // Consume the challenge exactly once.
        const consumedChallenge =
          await tx.twoFactorLoginChallenge.deleteMany({
            where: {
              id: challenge.id,
              attempts: { lt: MAX_ATTEMPTS },
              expiresAt: { gt: new Date() },
            },
          })

        if (consumedChallenge.count !== 1) {
          throw new Error('CHALLENGE_EXPIRED_OR_USED')
        }

        if (previousToken) {
          await tx.session.deleteMany({
            where: { sessionToken: previousToken },
          })
        }

        await tx.session.create({
          data: {
            userId: user.id,
            sessionToken: token,
            expiresAt,
            ipAddress,
            userAgent: userAgent ?? undefined,
          },
        })

        await tx.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        })
      })
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'RECOVERY_CODE_ALREADY_USED'
      ) {
        return NextResponse.json(
          { error: 'That recovery code has already been used. Please try another code.' },
          { status: 401 }
        )
      }

      if (
        error instanceof Error &&
        error.message === 'CHALLENGE_EXPIRED_OR_USED'
      ) {
        return NextResponse.json(
          { error: 'Your verification session has expired. Please sign in again.' },
          { status: 401 }
        )
      }

      throw error
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    })

    response.cookies.set('session_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    })

    return response
  } catch (error) {
    console.error('[signin 2FA] Error:', error)

    return NextResponse.json(
      { error: 'Unable to verify your sign-in. Please try again.' },
      { status: 500 }
    )
  }
}
