
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const createFamilySchema = z.object({
  name: z.string().trim().min(2).max(100),
})

function handleError(error: unknown) {
  if (error instanceof Error && error.message === 'UNAUTHORIZED') {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )
  }

  console.error('Families API error:', error)

  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  )
}

// GET: Retrieve families belonging to the logged-in user
export async function GET() {
  try {
    const user = await requireAuth()

    const families = await prisma.family.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          {
            members: {
              some: { userId: user.id },
            },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        ownerId: true,
        createdAt: true,
        members: {
          select: {
            userId: true,
            role: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      families: families.map((family) => ({
        id: family.id,
        name: family.name,
        createdAt: family.createdAt,
        memberCount: family.members.length,
        members: family.members.map((member) => ({
          ...member.user,
          role: member.role,
        })),
        role:
          family.ownerId === user.id
            ? 'OWNER'
            : family.members.find((member) => member.userId === user.id)?.role ??
              'VIEWER',
      })),
    })
  } catch (error) {
    return handleError(error)
  }
}

// POST: Create a family and register its creator as OWNER
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const parsed = createFamilySchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide a valid family name.' },
        { status: 400 }
      )
    }

    const family = await prisma.$transaction(async (tx) => {
      const newFamily = await tx.family.create({
        data: {
          name: parsed.data.name,
          ownerId: user.id,
        },
      })

      await tx.familyMember.create({
        data: {
          familyId: newFamily.id,
          userId: user.id,
          role: 'OWNER',
        },
      })

      return newFamily
    })

    return NextResponse.json(
      {
        success: true,
        family,
      },
      { status: 201 }
    )
  } catch (error) {
    return handleError(error)
  }
}
