import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getUploadUrl, generateStorageKey } from '@/lib/storage'

const schema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1),
  size: z.number().positive(),
  folderId: z.string().optional(),
})

const MAX_FILE_SIZE = 500 * 1024 * 1024 // 500 MB

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const data = schema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

    const { filename, contentType, size, folderId } = data.data

    if (size > MAX_FILE_SIZE) return NextResponse.json({ error: 'File exceeds maximum size of 500 MB' }, { status: 413 })

    // Check quota
    const available = Number(user.storageQuota) - Number(user.storageUsed)
    if (size > available) return NextResponse.json({ error: 'Storage quota exceeded' }, { status: 413 })

    // Verify folder ownership
    if (folderId) {
      const folder = await prisma.folder.findUnique({ where: { id: folderId } })
      if (!folder || folder.userId !== user.id) {
        return NextResponse.json({ error: 'Folder not found or access denied' }, { status: 403 })
      }
    }

    const storageKey = generateStorageKey(user.id, filename)
    const uploadUrl = await getUploadUrl(storageKey, contentType, size)

    // Pre-create file record
    const file = await prisma.file.create({
      data: {
        name: filename,
        originalName: filename,
        mimeType: contentType,
        size: BigInt(size),
        storageKey,
        userId: user.id,
        folderId: folderId ?? null,
        status: 'ACTIVE',
      },
    })

    return NextResponse.json({ uploadUrl, fileId: file.id, storageKey })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    console.error('[upload-url]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
