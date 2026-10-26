import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { generateToken } from '@/lib/auth'
import { sendPasswordResetEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 })

    // Always return same response to prevent email enumeration
    const successResponse = NextResponse.json({ success: true, message: 'If an account exists, a reset link has been sent.' })

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return successResponse

    // Invalidate old tokens
    await prisma.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    })

    const token = generateToken(48)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour
    await prisma.passwordReset.create({ data: { userId: user.id, token, expiresAt } })
    await sendPasswordResetEmail(email, user.name, token)

    return successResponse
  } catch (err) {
    console.error('[forgot-password]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
