import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateToken } from '@/lib/auth'
import { sendFamilyInvitationEmail } from '@/lib/email'

const schema = z.object({
  familyId: z.string(),
  email: z.string().email(),
  role: z.enum(['VIEWER', 'CONTRIBUTOR', 'FOLDER_MANAGER']).default('VIEWER'),
})

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const data = schema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

    const { familyId, email, role } = data.data

    const membership = await prisma.familyMember.findFirst({
      where: { familyId, userId: user.id, role: { in: ['OWNER', 'FOLDER_MANAGER'] } },
      include: { family: true },
    })
    if (!membership) return NextResponse.json({ error: 'Access denied' }, { status: 403 })

    const existing = await prisma.familyInvitation.findFirst({
      where: { familyId, email, status: 'PENDING' },
    })
    if (existing) return NextResponse.json({ error: 'An invitation has already been sent to this email' }, { status: 409 })

    const token = generateToken(48)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    const invitation = await prisma.familyInvitation.create({
      data: { familyId, senderId: user.id, email, role, token, expiresAt },
    })

    await sendFamilyInvitationEmail(email, user.name, membership.family.name, token)

    return NextResponse.json({ invitation }, { status: 201 })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    console.error('[family invite]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
