import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { sendPasswordChangedEmail } from '@/lib/email'

const schema = z.object({
  token: z.string().min(1),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = schema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

    const { token, password } = data.data
    const record = await prisma.passwordReset.findUnique({ where: { token }, include: { user: true } })
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired reset link' }, { status: 400 })
    }

    const newHash = await hashPassword(password)

    await prisma.$transaction([
      prisma.passwordReset.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.account.updateMany({
        where: { userId: record.userId, provider: 'credentials' },
        data: { accessToken: newHash },
      }),
      // Invalidate all sessions
      prisma.session.deleteMany({ where: { userId: record.userId } }),
      prisma.notification.create({
        data: {
          userId: record.userId,
          type: 'PASSWORD_CHANGED',
          title: 'Password Changed',
          message: 'Your account password was successfully updated.',
        },
      }),
    ])

    await sendPasswordChangedEmail(record.user.email, record.user.name)

    return NextResponse.json({ success: true, message: 'Password updated successfully' })
  } catch (err) {
    console.error('[reset-password]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
