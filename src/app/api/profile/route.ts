import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/auth'

const updateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  username: z.string().min(3).max(50).optional(),
  avatarUrl: z.string().url().optional(),
})

export async function GET() {
  try {
    const user = await requireAuth()
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, email: true, username: true, avatarUrl: true, role: true, emailVerified: true, storageQuota: true, storageUsed: true, createdAt: true, lastLoginAt: true },
    })
    if (!profile) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    return NextResponse.json({
      user: {
        ...profile,
        storageQuota: profile.storageQuota.toString(),
        storageUsed: profile.storageUsed.toString(),
      },
    })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const data = updateSchema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

    if (data.data.username) {
      const existing = await prisma.user.findFirst({ where: { username: data.data.username, NOT: { id: user.id } } })
      if (existing) return NextResponse.json({ error: 'Username already taken' }, { status: 409 })
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: data.data,
      select: { id: true, name: true, email: true, username: true, avatarUrl: true, role: true, emailVerified: true, storageQuota: true, storageUsed: true, createdAt: true, lastLoginAt: true },
    })
    return NextResponse.json({
      user: {
        ...updated,
        storageQuota: updated.storageQuota.toString(),
        storageUsed: updated.storageUsed.toString(),
      },
    })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
