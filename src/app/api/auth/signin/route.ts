
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { z } from 'zod'

import { prisma } from '@/lib/db'
import { verifyPassword, generateToken } from '@/lib/auth'

export const runtime = 'nodejs'

const schema = z.object({
  email: z.string().trim().email().transform(value => value.toLowerCase()),
  password: z.string().min(1),
  remember: z.boolean().optional(),
  invitationToken: z.string().min(1).optional(),
  portal: z.enum(['user', 'admin']).default('user'),
})

const SESSION_TTL_MS = {
  standard: 7 * 24 * 60 * 60 * 1000,
  remembered: 30 * 24 * 60 * 60 * 1000,
}

const CHALLENGE_TTL_MS = 5 * 60 * 1000

function hashChallengeToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input' },
        { status: 400 }
      )
    }

    const {
      email,
      password,
      remember,
      invitationToken,
      portal,
    } = parsed.data

    if (portal === 'admin' && invitationToken) {
      return NextResponse.json(
        { error: 'Family invitations must use the regular user sign-in page.' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        accounts: {
          where: { provider: 'credentials' },
        },
      },
    })

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const account = user.accounts[0]

    if (!account?.accessToken) {
      return NextResponse.json(
        {
          error: 'This account uses social sign-in. Please sign in with Google or Facebook.',
        },
        { status: 401 }
      )
    }

    const valid = await verifyPassword(password, account.accessToken)

    if (!valid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const allowUnverifiedLogin =
      process.env.ALLOW_UNVERIFIED_LOGIN === 'true'

    if (!user.emailVerified && !allowUnverifiedLogin) {
      return NextResponse.json(
        { error: 'Please verify your email first.' },
        { status: 403 }
      )
    }

    // Enforce the correct role for each sign-in portal.
    const isAdmin =
      user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'

    if (portal === 'admin' && !isAdmin) {
      return NextResponse.json(
        { error: 'Access denied. This account does not have administrator privileges.' },
        { status: 403 }
      )
    }

    if (portal === 'user' && isAdmin) {
      return NextResponse.json(
        { error: 'This is an administrator account. Please use the administrator sign-in page.' },
        { status: 403 }
      )
    }

    // Validate family invitations before creating a session or challenge.
    if (invitationToken) {
      const invitation = await prisma.familyInvitation.findUnique({
        where: { token: invitationToken },
        select: {
          email: true,
          status: true,
          expiresAt: true,
        },
      })

      if (!invitation) {
        return NextResponse.json(
          { error: 'This family invitation is invalid or no longer exists.' },
          { status: 404 }
        )
      }

      if (invitation.status !== 'PENDING') {
        return NextResponse.json(
          { error: 'This family invitation is no longer pending.' },
          { status: 409 }
        )
      }

      if (invitation.expiresAt <= new Date()) {
        return NextResponse.json(
          {
            error: 'This family invitation has expired. Ask the family member to send a new invitation.',
          },
          { status: 410 }
        )
      }

      if (invitation.email.trim().toLowerCase() !== email) {
        return NextResponse.json(
          {
            error: 'You must sign in using the email address that received this family invitation.',
          },
          { status: 403 }
        )
      }
    }

    // If 2FA is enabled, create a short-lived challenge instead of a session.
    if (user.twoFactorEnabled) {
      const challengeToken = generateToken(64)
      const challengeExpiresAt = new Date(
        Date.now() + CHALLENGE_TTL_MS
      )

      await prisma.twoFactorLoginChallenge.create({
        data: {
          userId: user.id,
          tokenHash: hashChallengeToken(challengeToken),
          portal: portal === 'admin' ? 'ADMIN' : 'USER',
          remember: remember ?? false,
          expiresAt: challengeExpiresAt,
        },
      })

      return NextResponse.json({
        success: true,
        requiresTwoFactor: true,
        challengeToken,
      })
    }

    // Accounts without 2FA continue through the normal sign-in flow.
    const token = generateToken(64)

    const expiresAt = new Date(
      Date.now() +
        (remember
          ? SESSION_TTL_MS.remembered
          : SESSION_TTL_MS.standard)
    )

    const previousToken = req.cookies.get('session_token')?.value

    const forwardedFor = req.headers.get('x-forwarded-for')
    const ipAddress = forwardedFor
      ?.split(',')[0]
      ?.trim()

    const userAgent = req.headers.get('user-agent')

    await prisma.$transaction(async (tx) => {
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
    console.error('[signin] Error:', error)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
