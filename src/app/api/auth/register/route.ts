
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { prisma } from '@/lib/db'
import {
  hashPassword,
  generateToken,
} from '@/lib/auth'
import { sendVerificationEmail } from '@/lib/email'
import { notifyAdmins } from '@/lib/admin-notifications'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  invitationToken: z.string().min(1).optional(),
})

export async function POST(req: NextRequest) {
  try {
    // 1. Parse and validate request body.
    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      )
    }

    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Invalid input',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      )
    }

    const {
      name,
      email,
      password,
      invitationToken,
    } = parsed.data

    // 2. Validate family invitation if provided.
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
          {
            error: 'This family invitation is invalid or no longer exists.',
          },
          { status: 404 }
        )
      }

      if (invitation.status !== 'PENDING') {
        return NextResponse.json(
          {
            error: 'This family invitation is no longer pending.',
          },
          { status: 409 }
        )
      }

      if (invitation.expiresAt <= new Date()) {
        return NextResponse.json(
          {
            error:
              'This family invitation has expired. Ask the family member to send a new invitation.',
          },
          { status: 410 }
        )
      }

      if (invitation.email.trim().toLowerCase() !== email) {
        return NextResponse.json(
          {
            error:
              'Please register using the email address that received this family invitation.',
          },
          { status: 400 }
        )
      }
    }

    // 3. Check whether the account already exists.
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    })

    if (existing) {
      return NextResponse.json(
        {
          error:
            'An account with this email already exists. Please sign in instead.',
          code: 'ACCOUNT_ALREADY_EXISTS',
        },
        { status: 409 }
      )
    }

    // 4. Prepare password and email verification token.
    const passwordHash = await hashPassword(password)
    const verificationToken = generateToken(48)

    const expiresAt = new Date(
      Date.now() + 24 * 60 * 60 * 1000
    )

    // 5. Create account-related records atomically.
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
        },
      })

      // Create default settings for the new user.
      // Google Drive is recommended, but connection is not required yet.
      await tx.userSettings.create({
        data: {
          userId: newUser.id,
          storageProvider: 'GOOGLE_DRIVE',
        },
      })

      await tx.account.create({
        data: {
          userId: newUser.id,
          provider: 'credentials',
          providerAccountId: email,
          accessToken: passwordHash,
        },
      })

      await tx.emailVerification.create({
        data: {
          userId: newUser.id,
          token: verificationToken,
          expiresAt,
        },
      })

      // Welcome notification for the new user.
      await tx.notification.create({
        data: {
          userId: newUser.id,
          type: 'REGISTRATION',
          title: 'Welcome to FamilyVault!',
          message:
            'Your account has been created. Please verify your email address.',
        },
      })

      return newUser
    })

    // 6. Notify administrators.
    // Registration must not fail if administrator notification fails.
    try {
      await notifyAdmins({
        type: 'REGISTRATION',
        title: 'New user registered',
        message: `${name} (${email}) has created a FamilyVault account.`,
        link: '/admin/users',
      })
    } catch (notificationError) {
      console.error(
        '[admin-registration-notification]',
        notificationError
      )
    }

    // 7. Send email verification after the database transaction.
    // A mail service failure must not undo successful registration.
    let verificationEmailSent = true

    try {
      await sendVerificationEmail(
        email,
        name,
        verificationToken
      )
    } catch (emailError) {
      verificationEmailSent = false

      console.error(
        '[registration-verification-email]',
        emailError
      )
    }

    // 8. Return registration result.
    return NextResponse.json(
      {
        success: true,
        message: verificationEmailSent
          ? invitationToken
            ? 'Account created. Verify your email, then return to your family invitation and sign in to accept it.'
            : 'Account created. Please check your email to verify.'
          : 'Your account was created, but the verification email could not be sent. Please try again later or contact support.',
        verificationEmailSent,
      },
      { status: 201 }
    )
  } catch (err) {
    // Handle duplicate registration caused by simultaneous requests.
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      err.code === 'P2002'
    ) {
      return NextResponse.json(
        {
          error:
            'An account with this email already exists. Please sign in instead.',
          code: 'ACCOUNT_ALREADY_EXISTS',
        },
        { status: 409 }
      )
    }

    console.error('[register]', err)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
