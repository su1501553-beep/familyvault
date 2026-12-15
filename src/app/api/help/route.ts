
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const helpSchema = z.object({
  subject: z.string().trim().min(3).max(120),
  category: z.enum([
    'ACCOUNT',
    'FILE_STORAGE',
    'FAMILY_SHARING',
    'SECURITY',
    'BILLING',
    'OTHER',
  ]),
  message: z.string().trim().min(10).max(5000),
})

// GET: Load the signed-in user's profile and recent support requests
export async function GET() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        email: true,
      },
    })

    if (!profile) {
      return NextResponse.json(
        { error: 'User not found.' },
        { status: 404 }
      )
    }

    const inquiries = await prisma.contactInquiry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        subject: true,
        category: true,
        message: true,
        status: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      profile: {
        name: profile.name,
        email: profile.email,
      },
      inquiries,
    })
  } catch (error) {
    console.error('[Help GET]', error)

    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Please sign in to continue.' },
        { status: 401 }
      )
    }

    return NextResponse.json(
      { error: 'Unable to load help information.' },
      { status: 500 }
    )
  }
}

// POST: Submit a support request using the user's actual account details
export async function POST(request: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const body = await request.json()
    const parsed = helpSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Please check your form information.',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      )
    }

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        name: true,
        email: true,
      },
    })

    if (!profile) {
      return NextResponse.json(
        { error: 'User not found.' },
        { status: 404 }
      )
    }

    const inquiry = await prisma.contactInquiry.create({
      data: {
        userId: user.id,
        fullName: profile.name,
        email: profile.email,
        subject: parsed.data.subject,
        category: parsed.data.category,
        message: parsed.data.message,
      },
      select: {
        id: true,
        subject: true,
        category: true,
        status: true,
        createdAt: true,
      },
    })

    return NextResponse.json(
      {
        message: 'Your support request has been submitted successfully.',
        inquiry,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[Help POST]', error)

    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Please sign in to submit a support request.' },
        { status: 401 }
      )
    }

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Unable to submit your support request. Please try again.' },
      { status: 500 }
    )
  }
}
