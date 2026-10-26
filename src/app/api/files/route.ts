import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth()
    const { searchParams } = new URL(req.url)
    const folderId = searchParams.get('folderId') ?? null
    const search = searchParams.get('search') ?? ''
    const category = searchParams.get('category') ?? ''
    const sort = searchParams.get('sort') ?? 'createdAt'
    const order = searchParams.get('order') === 'asc' ? 'asc' : 'desc'
    const page = Math.max(1, Number(searchParams.get('page') ?? 1))
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') ?? 20)))
    const skip = (page - 1) * limit

    const where: any = { userId: user.id, status: 'ACTIVE' }
    if (folderId) where.folderId = folderId
    else if (searchParams.get('folderId') === 'root') where.folderId = null
    if (search) where.name = { contains: search, mode: 'insensitive' }
    if (category) {
      const mimeMap: Record<string, string[]> = {
        images: ['image/'],
        videos: ['video/'],
        audio: ['audio/'],
        documents: ['application/msword', 'application/vnd.openxmlformats'],
        pdfs: ['application/pdf'],
        archives: ['application/zip', 'application/x-tar', 'application/gzip'],
      }
      const prefixes = mimeMap[category]
      if (prefixes) where.mimeType = { in: prefixes.map(p => ({ startsWith: p })) }
    }

    const orderBy: any = {}
    if (['name', 'size', 'createdAt', 'updatedAt'].includes(sort)) orderBy[sort] = order

    const [files, total] = await Promise.all([
      prisma.file.findMany({ where, orderBy, skip, take: limit }),
      prisma.file.count({ where }),
    ])

    return NextResponse.json({
      files: files.map(file => ({ ...file, size: file.size.toString() })),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    console.error('[files GET]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
