import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { deleteObject } from '@/lib/storage'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const file = await prisma.file.findUnique({ where: { id } })
    if (!file || file.userId !== user.id) return NextResponse.json({ error: 'File not found' }, { status: 404 })
    return NextResponse.json({ file })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const file = await prisma.file.findUnique({ where: { id } })
    if (!file || file.userId !== user.id) return NextResponse.json({ error: 'File not found' }, { status: 404 })

    const body = await req.json()
    const updateData: any = {}
    if (body.name && typeof body.name === 'string') updateData.name = body.name.trim()
    if (body.folderId !== undefined) updateData.folderId = body.folderId ?? null

    const updated = await prisma.file.update({ where: { id }, data: updateData })
    return NextResponse.json({ file: updated })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const file = await prisma.file.findUnique({ where: { id } })
    if (!file || file.userId !== user.id) return NextResponse.json({ error: 'File not found' }, { status: 404 })

    if (file.status === 'TRASHED') {
      // Permanent delete
      await deleteObject(file.storageKey)
      await prisma.file.delete({ where: { id } })
      await prisma.user.update({ where: { id: user.id }, data: { storageUsed: { decrement: file.size } } })
    } else {
      // Move to trash
      await prisma.file.update({ where: { id }, data: { status: 'TRASHED', trashedAt: new Date() } })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
