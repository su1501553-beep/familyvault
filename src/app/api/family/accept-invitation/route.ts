

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const acceptInvitationSchema = z.object({
  token: z.string().trim().min(1, 'Invitation token is required'),
})

export async function POST(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    // 1. Authenticate the current user
    const user = await requireAuth()

    // 2. Validate request body
    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body.' },
        { status: 400 }
      )
    }

    const validation = acceptInvitationSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'A valid invitation token is required.' },
        { status: 400 }
      )
    }

    const { token } = validation.data

    // 3. Find invitation and related family information
    const invitation = await prisma.familyInvitation.findUnique({
      where: { token },
      include: {
        family: {
          select: {
            id: true,
            name: true,
            ownerId: true,
          },
        },
      },
    })

    if (!invitation) {
      return NextResponse.json(
        {
          error: 'This invitation could not be found or is invalid.',
          code: 'INVITATION_NOT_FOUND',
        },
        { status: 404 }
      )
    }

    // 4. Check invitation status
    if (invitation.status !== 'PENDING') {
      return NextResponse.json(
        {
          error: 'This invitation has already been used or is no longer pending.',
          code: 'INVITATION_NOT_PENDING',
        },
        { status: 409 }
      )
    }

    // 5. Check invitation expiration
    const now = new Date()

    if (invitation.expiresAt <= now) {
      await prisma.familyInvitation.updateMany({
        where: {
          id: invitation.id,
          status: 'PENDING',
          expiresAt: { lte: now },
        },
        data: {
          status: 'EXPIRED',
        },
      })

      return NextResponse.json(
        {
          error: 'This invitation has expired. Please request a new invitation.',
          code: 'INVITATION_EXPIRED',
        },
        { status: 410 }
      )
    }

    // 6. Verify that the signed-in user's email matches
    // the email address that received the invitation.
    const invitedEmail = invitation.email.trim().toLowerCase()
    const accountEmail = user.email?.trim().toLowerCase()

    if (!accountEmail || accountEmail !== invitedEmail) {
      return NextResponse.json(
        {
          error: `This invitation was sent to ${invitation.email}. Please sign in using that email address.`,
          code: 'INVITATION_EMAIL_MISMATCH',
          invitedEmail: invitation.email,
        },
        { status: 403 }
      )
    }

    // 7. Prevent the family owner from accepting their own invitation
    if (invitation.family.ownerId === user.id) {
      return NextResponse.json(
        {
          error: 'You are already the owner of this family.',
          code: 'ALREADY_FAMILY_OWNER',
          familyId: invitation.familyId,
          familyName: invitation.family.name,
        },
        { status: 409 }
      )
    }

    // 8. Check whether the user is already a family member
    const existingMember = await prisma.familyMember.findUnique({
      where: {
        familyId_userId: {
          familyId: invitation.familyId,
          userId: user.id,
        },
      },
    })

    // 9. Accept invitation and create membership atomically
    const result = await prisma.$transaction(async (tx) => {
      // Accept only if the invitation is still pending and unexpired.
      const updatedInvitation = await tx.familyInvitation.updateMany({
        where: {
          id: invitation.id,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
        data: {
          status: 'ACCEPTED',
          receiverId: user.id,
        },
      })

      if (updatedInvitation.count !== 1) {
        throw new Error('INVITATION_ALREADY_PROCESSED')
      }

      // Create membership if necessary.
      // Existing member roles are never overwritten.
      await tx.familyMember.upsert({
        where: {
          familyId_userId: {
            familyId: invitation.familyId,
            userId: user.id,
          },
        },
        update: {},
        create: {
          familyId: invitation.familyId,
          userId: user.id,
          role: invitation.role,
        },
      })

      // Notify the invitation sender only for a new membership.
      if (!existingMember) {
        await tx.notification.create({
          data: {
            userId: invitation.senderId,
            type: 'INVITATION_ACCEPTED',
            title: 'Invitation Accepted',
            message: `${user.name} accepted your invitation to join ${invitation.family.name}.`,
          },
        })
      }

      return {
        familyId: invitation.familyId,
        familyName: invitation.family.name,
        role: invitation.role,
      }
    })

    // 10. Return successful response
    return NextResponse.json(
      {
        success: true,
        message: `You have successfully joined ${result.familyName}!`,
        familyId: result.familyId,
        familyName: result.familyName,
        role: result.role,
      },
      { status: 200 }
    )
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'UNAUTHORIZED') {
        return NextResponse.json(
          {
            error: 'Please sign in to accept this invitation.',
            code: 'UNAUTHORIZED',
          },
          { status: 401 }
        )
      }

      if (err.message === 'INVITATION_ALREADY_PROCESSED') {
        return NextResponse.json(
          {
            error: 'This invitation has already been accepted or expired.',
            code: 'INVITATION_ALREADY_PROCESSED',
          },
          { status: 409 }
        )
      }
    }

    console.error('[Accept Family Invitation]', err)

    return NextResponse.json(
      {
        error: 'An unexpected error occurred while accepting the invitation.',
        code: 'ACCEPT_INVITATION_FAILED',
      },
      { status: 500 }
    )
  }
}
