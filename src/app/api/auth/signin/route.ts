import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { verifyPassword, generateToken } from '@/lib/auth'

const schema = z.object({
  email: z.string().email().transform(value => value.trim().toLowerCase()),
  password: z.string().min(1),
  remember: z.boolean().optional(),
})

const SESSION_TTL_MS = {
  standard: 7 * 24 * 60 * 60 * 1000,
  remembered: 30 * 24 * 60 * 60 * 1000,
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = schema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

    const { email, password, remember } = data.data
    const user = await prisma.user.findUnique({
      where: { email },
      include: { accounts: { where: { provider: 'credentials' } } },
    })

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    const account = user.accounts[0]
    if (!account?.accessToken) {
      return NextResponse.json({ error: 'This account uses social sign-in. Please sign in with Google or Facebook.' }, { status: 401 })
    }

    const valid = await verifyPassword(password, account.accessToken)
    if (!valid) return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
      
console.info('[signin verification check]', {
  email,
  emailVerified: user.emailVerified,
  isVerified: Boolean(user.emailVerified),
})

if (!user.emailVerified) {
  return NextResponse.json(
    { error: 'Please verify your email address before signing in.' },
    { status: 403 },
  )
}

    const token = generateToken(64)
    const expiresAt = new Date(Date.now() + (remember ? SESSION_TTL_MS.remembered : SESSION_TTL_MS.standard))
    await prisma.session.create({
      data: {
        userId: user.id,
        sessionToken: token,
        expiresAt,
        ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim(),
        userAgent: req.headers.get('user-agent') ?? undefined,
      },
    })

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })

    const res = NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, avatarUrl: user.avatarUrl },
    })

    res.cookies.set('session_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    })

    return res
  } catch (err) {
    console.error('[signin]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
