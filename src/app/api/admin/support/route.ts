
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { sendSupportReplyEmail } from '@/lib/email'

const validStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const

function authError(err: unknown) {
  if (err instanceof Error && err.message === 'UNAUTHORIZED') {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )
  }

  if (err instanceof Error && err.message === 'FORBIDDEN') {
    return NextResponse.json(
      { error: 'Admin access required' },
      { status: 403 }
    )
  }

  return null
}

// GET /api/admin/support
// List inquiries and return the total unread count.
export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(req.url)
    const page = Math.max(1, Number(searchParams.get('page') ?? 1) || 1)
    const limit = 20
    const search = (searchParams.get('search') ?? '').trim()
    const requestedStatus = searchParams.get('status')

    const where: {
      status?: (typeof validStatuses)[number]
      OR?: Array<Record<string, unknown>>
    } = {}

    if (
      requestedStatus &&
      validStatuses.includes(requestedStatus as (typeof validStatuses)[number])
    ) {
      where.status = requestedStatus as (typeof validStatuses)[number]
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { subject: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [inquiries, total, counts, unreadCount] = await Promise.all([
      prisma.contactInquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),

      prisma.contactInquiry.count({ where }),

      prisma.contactInquiry.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),

      // Count all unread inquiries, independent of filters.
      prisma.contactInquiry.count({
        where: { isRead: false },
      }),
    ])

    return NextResponse.json({
      inquiries,
      total,
      unreadCount,
      page,
      pages: Math.ceil(total / limit),
      counts: Object.fromEntries(
        validStatuses.map(status => [
          status,
          counts.find(item => item.status === status)?._count._all ?? 0,
        ])
      ),
    })
  } catch (err) {
    const response = authError(err)
    if (response) return response

    console.error('[admin support GET]', err)

    return NextResponse.json(
      { error: 'Unable to load support inquiries' },
      { status: 500 }
    )
  }
}

// PATCH /api/admin/support
// Mark an inquiry as read, update its status, or send an admin reply.
export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await req.json()

 const forwardedFor = req.headers.get('x-forwarded-for')
const ipAddress =
  req.headers.get('x-real-ip') ??
  forwardedFor?.split(',')[0]?.trim() ??
  null
  
    const id = typeof body.id === 'string' ? body.id.trim() : ''
    const reply = typeof body.reply === 'string' ? body.reply.trim() : ''
    const status = body.status

    if (!id) {
      return NextResponse.json(
        { error: 'Inquiry ID is required' },
        { status: 400 }
      )
    }

    // Mark an inquiry as read.
    if (body.markRead === true) {
      const inquiry = await prisma.contactInquiry.findUnique({
        where: { id },
        select: { id: true },
      })

      if (!inquiry) {
        return NextResponse.json(
          { error: 'Inquiry not found' },
          { status: 404 }
        )
      }

      const updated = await prisma.contactInquiry.update({
        where: { id },
        data: { isRead: true },
      })

      return NextResponse.json({
        success: true,
        inquiry: updated,
        message: 'Inquiry marked as read',
      })
    }

    if (
      status !== undefined &&
      !validStatuses.includes(status)
    ) {
      return NextResponse.json(
        { error: 'Invalid inquiry status' },
        { status: 400 }
      )
    }

    if (
      body.reply !== undefined &&
      (!reply || reply.length > 5000)
    ) {
      return NextResponse.json(
        { error: 'Reply must contain 1–5000 characters' },
        { status: 400 }
      )
    }

    if (status === undefined && body.reply === undefined) {
      return NextResponse.json(
        { error: 'Provide a status or reply' },
        { status: 400 }
      )
    }

    const inquiry = await prisma.contactInquiry.findUnique({
      where: { id },
    })

    if (!inquiry) {
      return NextResponse.json(
        { error: 'Inquiry not found' },
        { status: 404 }
      )
    }

    // Send the reply before recording it as sent.
    if (body.reply !== undefined) {
      await sendSupportReplyEmail(
        inquiry.email,
        inquiry.fullName,
        inquiry.subject,
        reply
      )
    }

    const updated = await prisma.contactInquiry.update({
      where: { id },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(body.reply !== undefined
          ? {
              adminNote: reply,
              status: status ?? 'IN_PROGRESS',
            }
          : {}),
      },
    })

    await prisma.auditLog.create({
     data: {
  userId: admin.id,
  ipAddress,
        action:
          body.reply !== undefined
            ? 'REPLY_SUPPORT_INQUIRY'
            : 'UPDATE_SUPPORT_INQUIRY',
        entity: 'ContactInquiry',
        entityId: id,
        metadata: {
          status: updated.status,
          replySent: body.reply !== undefined,
        },
      },
    })

    return NextResponse.json({
      success: true,
      inquiry: updated,
      message:
        body.reply !== undefined
          ? 'Reply sent successfully'
          : 'Inquiry updated successfully',
    })
  } catch (err) {
    const response = authError(err)
    if (response) return response

    console.error('[admin support PATCH]', err)

    return NextResponse.json(
      { error: 'Unable to update support inquiry or send reply' },
      { status: 500 }
    )
  }
}
