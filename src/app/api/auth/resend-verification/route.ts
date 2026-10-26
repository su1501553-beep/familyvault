import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { generateToken } from '@/lib/auth'
import { sendVerificationEmail } from '@/lib/email'

const schema = z.object({ email: z.string().email().transform(value => value.trim().toLowerCase()) })

export async function POST(req: NextRequest) {
  try {
    const data = schema.safeParse(await req.json())
    if (!data.success) return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })

    const response = NextResponse.json({
      success: true,
      message: 'If an unverified account exists for that address, a new verification link has been sent.',
    })
    const user = await prisma.user.findUnique({ where: { email: data.data.email } })
    if (!user || user.emailVerified) return response

    const token = generateToken(48)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
    await prisma.$transaction([
      prisma.emailVerification.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.emailVerification.create({ data: { userId: user.id, token, expiresAt } }),
    ])
    await sendVerificationEmail(user.email, user.name, token)

    return response
  } catch (err) {
    console.error('[resend-verification]', err)
    return NextResponse.json({ error: 'Unable to resend the verification email. Please try again.' }, { status: 500 })
  }
}
