
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

const schema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  subject: z.string().trim().min(3).max(200),
  category: z.string().trim().min(1),
  message: z.string().trim().min(20).max(5000),
})

// Admin-only: retrieve contact inquiries
export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(req.url)
    const page = Math.max(1, Number(searchParams.get('page') ?? 1) || 1)
    const limit = 20
    const skip = (page - 1) * limit

    const [inquiries, total] = await Promise.all([
      prisma.contactInquiry.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.contactInquiry.count(),
    ])

    return NextResponse.json({ inquiries, total, page })
  } catch (err) {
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

    console.error('[contact GET]', err)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Public: submit a new contact inquiry
export async function POST(req: NextRequest) {
  try {
    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      )
    }

    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Please check your submitted information.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      )
    }

    const inquiry = await prisma.contactInquiry.create({
      data: {
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        subject: parsed.data.subject,
        category: parsed.data.category,
        message: parsed.data.message,
        status: 'OPEN',
      },
      select: {
        id: true,
        subject: true,
        status: true,
        createdAt: true,
      },
    })
// Notify all administrators about the new inquiry.
try {
  const admins = await prisma.user.findMany({
    where: {
      role: {
        in: ['ADMIN', 'SUPER_ADMIN'],
      },
    },
    select: {
      id: true,
    },
  })

  if (admins.length > 0) {
    await prisma.notification.createMany({
      data: admins.map(admin => ({
        userId: admin.id,
        type: 'GENERAL',
        title: 'New Support Inquiry',
        message: `${parsed.data.fullName} submitted a new inquiry: ${parsed.data.subject}`,
        link: '/admin/support',
      })),
    })
  }
} catch (notificationError) {
  console.error('[contact notification]', notificationError)
}
    return NextResponse.json(
      {
        success: true,
        message: 'Your message has been submitted successfully.',
        inquiry,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error('[contact POST]', err)

    return NextResponse.json(
      { error: 'Unable to submit your message. Please try again later.' },
      { status: 500 }
    )
  }
}


