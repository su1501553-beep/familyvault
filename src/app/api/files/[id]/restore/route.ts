import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const file = await prisma.file.findUnique({ where: { id } })
    if (!file || file.userId !== user.id) return NextResponse.json({ error: 'File not found' }, { status: 404 })
    if (file.status !== 'TRASHED') return NextResponse.json({ error: 'File is not in trash' }, { status: 400 })

    await prisma.file.update({ where: { id }, data: { status: 'ACTIVE', trashedAt: null } })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
