
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const favoriteSchema = z.object({
  fileId: z.string().min(1),
})

function handleError(error: unknown) {
  if (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  ) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )
  }

  console.error('Favorites API error:', error)

  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  )
}

export async function GET() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const favorites = await prisma.favorite.findMany({
      where: {
        userId: user.id,
        fileId: { not: null },
file: {
  is: {
    status: 'ACTIVE',
    uploadCompletedAt: { not: null },
  },
},
      },
      include: {
        file: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    const result = favorites
      .filter((favorite) => favorite.file !== null)
      .map((favorite) => ({
        id: favorite.id,
        createdAt: favorite.createdAt,
        file: {
          ...favorite.file!,
          size: favorite.file!.size.toString(),
        },
      }))

    return NextResponse.json({ favorites: result })
  } catch (error) {
    return handleError(error)
  }
}

export async function POST(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const body = await req.json()
    const parsed = favoriteSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'A valid file ID is required' },
        { status: 400 }
      )
    }

    const { fileId } = parsed.data

    const file = await prisma.file.findFirst({
      where: {
        id: fileId,
        userId: user.id,
        status: 'ACTIVE',
        uploadCompletedAt: { not: null },
      },
    })

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    const favorite = await prisma.favorite.upsert({
      where: {
        userId_fileId: {
          userId: user.id,
          fileId,
        },
      },
      create: {
        userId: user.id,
        fileId,
      },
      update: {},
    })

    return NextResponse.json(
      { message: 'File added to favorites', favorite },
      { status: 200 }
    )
  } catch (error) {
    return handleError(error)
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const fileId = req.nextUrl.searchParams.get('fileId')

    if (!fileId) {
      return NextResponse.json(
        { error: 'File ID is required' },
        { status: 400 }
      )
    }

    const result = await prisma.favorite.deleteMany({
      where: {
        userId: user.id,
        fileId,
      },
    })

    if (result.count === 0) {
      return NextResponse.json(
        { error: 'Favorite not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      message: 'File removed from favorites',
    })
  } catch (error) {
    return handleError(error)
  }
}
