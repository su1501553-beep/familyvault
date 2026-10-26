import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const { fileId } = await req.json()
    if (!fileId) return NextResponse.json({ error: 'fileId required' }, { status: 400 })

    const file = await prisma.file.findUnique({ where: { id: fileId } })
    if (!file || file.userId !== user.id) return NextResponse.json({ error: 'File not found' }, { status: 404 })

    // Update storage usage
    await prisma.user.update({
      where: { id: user.id },
      data: { storageUsed: { increment: file.size } },
    })

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'UPLOAD_COMPLETE',
        title: 'Upload Complete',
        message: `"${file.name}" was uploaded successfully.`,
      },
    })

    // Check if approaching quota (90%)
    const updated = await prisma.user.findUnique({ where: { id: user.id } })
    if (updated && Number(updated.storageUsed) / Number(updated.storageQuota) > 0.9) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: 'STORAGE_WARNING',
          title: 'Storage Warning',
          message: 'You are using over 90% of your storage quota.',
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    console.error('[upload-complete]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
