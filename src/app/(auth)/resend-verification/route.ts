
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { generateToken } from '@/lib/auth'
import { sendVerificationEmail } from '@/lib/email'

const schema = z.object({
  email: z.string().email().transform(value => value.trim().toLowerCase()),
})

export async function POST(req: NextRequest) {
  let newVerificationId: string | undefined

  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 },
      )
    }

    const { email } = parsed.data

    const user = await prisma.user.findUnique({
      where: { email },
    })

    // Use a generic response so the endpoint doesn't reveal
    // whether an email address has an account.
    const genericResponse = {
      success: true,
      message:
        'If an unverified account exists for this email, a verification email will be sent.',
    }

    if (!user || user.emailVerified) {
      return NextResponse.json(genericResponse)
    }

    const token = generateToken(48)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const verification = await prisma.emailVerification.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    })

    newVerificationId = verification.id

    await sendVerificationEmail(user.email, user.name, token)

    // Invalidate older unused tokens only after the email
    // provider accepts the new verification email.
    await prisma.emailVerification.updateMany({
      where: {
        userId: user.id,
        usedAt: null,
        id: { not: verification.id },
      },
      data: { usedAt: new Date() },
    })

    return NextResponse.json(genericResponse)
  } catch (error) {
    console.error('[resend-verification]', error)

    // Remove the newly created token if sending failed.
    if (newVerificationId) {
      try {
        await prisma.emailVerification.delete({
          where: { id: newVerificationId },
        })
      } catch (cleanupError) {
        console.error(
          '[resend-verification] Token cleanup failed',
          cleanupError,
        )
      }
    }

    return NextResponse.json(
      { error: 'Unable to send the verification email right now. Please try again later.' },
      { status: 500 },
    )
  }
}
