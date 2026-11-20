
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

const updateSchema = z
  .object({
    id: z.string().min(1).optional(),
    markAllRead: z.boolean().optional(),
  })
  .refine(
    (data) => data.markAllRead === true || Boolean(data.id),
    {
      message: 'Provide a notification ID or markAllRead: true.',
    }
  )

function handleAuthError(error: unknown) {
  if (error instanceof Error && error.message === 'UNAUTHORIZED') {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )
  }

  if (error instanceof Error && error.message === 'FORBIDDEN') {
    return NextResponse.json(
      { error: 'Administrator access required' },
      { status: 403 }
    )
  }

  return null
}

export async function GET() {
  try {
    const admin = await requireAdmin()

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: admin.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: {
          userId: admin.id,
          isRead: false,
        },
      }),
    ])

    return NextResponse.json(
      { notifications, unreadCount },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    )
  } catch (error) {
    const authResponse = handleAuthError(error)
    if (authResponse) return authResponse

    console.error('[admin-notifications-get]', error)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin()

    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      )
    }

    const parsed = updateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Invalid notification update',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      )
    }

    if (parsed.data.markAllRead === true) {
      await prisma.notification.updateMany({
        where: {
          userId: admin.id,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      })

      return NextResponse.json({ success: true })
    }

    const result = await prisma.notification.updateMany({
      where: {
        id: parsed.data.id,
        userId: admin.id,
      },
      data: {
        isRead: true,
      },
    })

    if (result.count === 0) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    const authResponse = handleAuthError(error)
    if (authResponse) return authResponse

    console.error('[admin-notifications-patch]', error)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
