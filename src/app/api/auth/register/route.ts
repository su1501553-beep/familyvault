import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { hashPassword, generateToken } from '@/lib/auth'
import { sendVerificationEmail } from '@/lib/email'

const schema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().transform(value => value.trim().toLowerCase()),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = schema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input', details: data.error.flatten() }, { status: 400 })

    const { name, email, password } = data.data
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })

    const passwordHash = await hashPassword(password)
    const user = await prisma.user.create({
      data: { name, email },
    })

    // Store hashed password in Account model
    await prisma.account.create({
      data: { userId: user.id, provider: 'credentials', providerAccountId: email, accessToken: passwordHash },
    })

    // Email verification token
    const token = generateToken(48)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h
    await prisma.emailVerification.create({ data: { userId: user.id, token, expiresAt } })

    await sendVerificationEmail(email, name, token)

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'REGISTRATION',
        title: 'Welcome to FamilyVault!',
        message: 'Your account has been created. Please verify your email address.',
      },
    })

    return NextResponse.json({ success: true, message: 'Account created. Please check your email to verify.' }, { status: 201 })
  } catch (err) {
    console.error('[register]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
