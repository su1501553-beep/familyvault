import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const schema = z.object({
  name: z.string().min(1).max(255),
  parentId: z.string().optional(),
  color: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth()
    const parentId = new URL(req.url).searchParams.get('parentId') ?? null
    const folders = await prisma.folder.findMany({
      where: { userId: user.id, parentId },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json({ folders })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const data = schema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

    const { name, parentId, color } = data.data

    if (parentId) {
      const parent = await prisma.folder.findUnique({ where: { id: parentId } })
      if (!parent || parent.userId !== user.id) return NextResponse.json({ error: 'Parent folder not found' }, { status: 404 })
    }

    const folder = await prisma.folder.create({
      data: { name, userId: user.id, parentId: parentId ?? null, color },
    })

    return NextResponse.json({ folder }, { status: 201 })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
