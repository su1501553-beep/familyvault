
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const requestSchema = z.object({
  reason: z.string().trim().max(1000).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()

    const forwardedFor = req.headers.get('x-forwarded-for')
const ipAddress =
  req.headers.get('x-real-ip') ??
  forwardedFor?.split(',')[0]?.trim() ??
  null

    let body: unknown = {}

    try {
      body = await req.json()
    } catch {
      // An empty request body is allowed.
    }

    const parsed = requestSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid deletion request.' },
        { status: 400 }
      )
    }

    const existingRequest = await prisma.accountDeletion.findFirst({
      where: {
        userId: user.id,
        processedAt: null,
      },
      orderBy: {
        requestedAt: 'desc',
      },
    })

    if (existingRequest) {
      return NextResponse.json(
        {
          error: 'You already have a pending account deletion request.',
          request: existingRequest,
        },
        { status: 409 }
      )
    }

   const deletionRequest = await prisma.$transaction(async (tx) => {
  const request = await tx.accountDeletion.create({
    data: {
      userId: user.id,
      reason: parsed.data.reason || null,
    },
    select: {
      id: true,
      requestedAt: true,
      processedAt: true,
    },
  })

  await tx.auditLog.create({
  data: {
    userId: user.id,
    ipAddress,
    action: 'ACCOUNT_DELETION_REQUESTED',
      entity: 'AccountDeletion',
      entityId: request.id,
    },
  })

  return request
})
    return NextResponse.json(
      {
        message: 'Your account deletion request has been submitted.',
        request: deletionRequest,
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      )
    }

    console.error('[Account deletion POST]', error)

    return NextResponse.json(
      { error: 'Unable to submit your deletion request.' },
      { status: 500 }
    )
  }
}
