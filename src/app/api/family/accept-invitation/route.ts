import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const { token } = await req.json()
    if (!token) return NextResponse.json({ error: 'Token required' }, { status: 400 })

    const inv = await prisma.familyInvitation.findUnique({ where: { token } })
    if (!inv || inv.status !== 'PENDING' || inv.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 400 })
    }
    if (inv.email !== user.email) {
      return NextResponse.json({ error: 'This invitation was sent to a different email address' }, { status: 403 })
    }

    await prisma.$transaction([
      prisma.familyInvitation.update({ where: { id: inv.id }, data: { status: 'ACCEPTED', receiverId: user.id } }),
      prisma.familyMember.upsert({
        where: { familyId_userId: { familyId: inv.familyId, userId: user.id } },
        update: { role: inv.role },
        create: { familyId: inv.familyId, userId: user.id, role: inv.role },
      }),
      prisma.notification.create({
        data: { userId: inv.senderId, type: 'INVITATION_ACCEPTED', title: 'Invitation Accepted', message: `${user.name} accepted your family invitation.` },
      }),
    ])

    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
