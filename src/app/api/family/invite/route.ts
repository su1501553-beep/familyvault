
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth, generateToken } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { sendFamilyInvitationEmail } from '@/lib/email'

const schema = z.object({
  familyId: z.string().min(1),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  role: z
    .enum(['VIEWER', 'CONTRIBUTOR', 'FOLDER_MANAGER'])
    .default('VIEWER'),
})

export async function POST(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    // Validate request body
    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      )
    }

    const data = schema.safeParse(body)

    if (!data.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: data.error.flatten() },
        { status: 400 }
      )
    }

    const { familyId, email: normalizedEmail, role } = data.data

    // Find the family
    const family = await prisma.family.findUnique({
      where: { id: familyId },
    })

    if (!family) {
      return NextResponse.json(
        { error: 'Family not found' },
        { status: 404 }
      )
    }

    // Check whether the logged-in user is the owner or a family member
    const isOwner = family.ownerId === user.id

    const membership = await prisma.familyMember.findUnique({
      where: {
        familyId_userId: {
          familyId,
          userId: user.id,
        },
      },
    })

    if (!isOwner && !membership) {
      return NextResponse.json(
        { error: 'You must be a family member to invite people' },
        { status: 403 }
      )
    }

    // Only the owner can assign the FOLDER_MANAGER role
    if (!isOwner && role === 'FOLDER_MANAGER') {
      return NextResponse.json(
        { error: 'Only the family owner can assign the Folder Manager role' },
        { status: 403 }
      )
    }

    // Prevent inviting the sender
    if (normalizedEmail === user.email.trim().toLowerCase()) {
      return NextResponse.json(
        { error: 'You cannot invite your own email address' },
        { status: 400 }
      )
    }

    // Prevent inviting someone who is already a family member
    const existingMember = await prisma.familyMember.findFirst({
      where: {
        familyId,
        user: {
          email: normalizedEmail,
        },
      },
    })

    if (existingMember) {
      return NextResponse.json(
        { error: 'This user is already a family member' },
        { status: 409 }
      )
    }

    // Check for an existing pending invitation
    const existingInvitation = await prisma.familyInvitation.findFirst({
      where: {
        familyId,
        email: normalizedEmail,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
    })

    // Resend an existing invitation instead of creating a duplicate
    if (existingInvitation) {
      try {
        await sendFamilyInvitationEmail(
          normalizedEmail,
          user.name,
          family.name,
          existingInvitation.token
        )

        return NextResponse.json({
          success: true,
          message: 'Existing invitation email sent again',
          invitation: {
            id: existingInvitation.id,
            email: existingInvitation.email,
            role: existingInvitation.role,
            status: existingInvitation.status,
            expiresAt: existingInvitation.expiresAt,
          },
        })
      } catch (emailError) {
        console.error('[family invite resend]', emailError)

        return NextResponse.json(
          {
            error: 'The invitation exists, but the email could not be sent. Please try again.',
          },
          { status: 500 }
        )
      }
    }

    // Create a new invitation
    const token = generateToken(48)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    const invitation = await prisma.familyInvitation.create({
      data: {
        familyId,
        senderId: user.id,
        email: normalizedEmail,
        role,
        token,
        expiresAt,
      },
    })

    // Send the invitation email
    try {
      await sendFamilyInvitationEmail(
        normalizedEmail,
        user.name,
        family.name,
        token
      )
    } catch (emailError) {
      console.error('[family invite email]', emailError)

      // Keep the pending invitation so the user can retry
      return NextResponse.json(
        {
          error: 'The invitation was created, but the email could not be sent. Please try again.',
          invitationId: invitation.id,
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Family invitation sent successfully',
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          status: invitation.status,
          expiresAt: invitation.expiresAt,
        },
      },
      { status: 201 }
    )
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    console.error('[family invite]', err)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
