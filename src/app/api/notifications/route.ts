import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth()
    const unreadOnly = new URL(req.url).searchParams.get('unread') === 'true'
    const where: any = { userId: user.id }
    if (unreadOnly) where.isRead = false

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50 }),
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
    ])
    return NextResponse.json({ notifications, unreadCount })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth()
    const { id, markAllRead } = await req.json()
    if (markAllRead) {
      await prisma.notification.updateMany({ where: { userId: user.id, isRead: false }, data: { isRead: true } })
    } else if (id) {
      const notif = await prisma.notification.findUnique({ where: { id } })
      if (notif?.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      await prisma.notification.update({ where: { id }, data: { isRead: true } })
    }
    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
