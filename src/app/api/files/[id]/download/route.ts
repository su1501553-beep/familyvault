import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getDownloadUrl } from '@/lib/storage'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    const file = await prisma.file.findUnique({ where: { id } })

    if (!file || file.status !== 'ACTIVE') return NextResponse.json({ error: 'File not found' }, { status: 404 })

    // Check ownership or shared access
    if (file.userId !== user.id) {
      // Check if file is shared with the user via family
      const hasAccess = await prisma.share.findFirst({
        where: { fileId: file.id, family: { members: { some: { userId: user.id } } } },
      })
      if (!hasAccess) return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const url = await getDownloadUrl(file.storageKey, file.originalName)
    return NextResponse.json({ url, filename: file.originalName })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    console.error('[download]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
