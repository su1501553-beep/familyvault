import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json()
    if (!token) return NextResponse.json({ error: 'Token is required' }, { status: 400 })

    const record = await prisma.emailVerification.findUnique({ where: { token } })
    if (!record) return NextResponse.json({ error: 'Invalid or expired verification link' }, { status: 400 })
    if (record.usedAt) return NextResponse.json({ error: 'This link has already been used' }, { status: 400 })
    if (record.expiresAt < new Date()) return NextResponse.json({ error: 'This verification link has expired' }, { status: 400 })

    await prisma.$transaction([
      prisma.emailVerification.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.user.update({ where: { id: record.userId }, data: { emailVerified: new Date() } }),
      prisma.notification.create({
        data: {
          userId: record.userId,
          type: 'EMAIL_VERIFIED',
          title: 'Email Verified',
          message: 'Your email address has been successfully verified.',
        },
      }),
    ])

    return NextResponse.json({ success: true, message: 'Email verified successfully' })
  } catch (err) {
    console.error('[verify-email]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
