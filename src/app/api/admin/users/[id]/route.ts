import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin()
    const { id } = await params
    const body = await req.json()
    const { isActive, role, storageQuota } = body

    const updateData: any = {}
    if (typeof isActive === 'boolean') updateData.isActive = isActive
    if (role && ['USER', 'ADMIN'].includes(role)) updateData.role = role
    if (storageQuota) updateData.storageQuota = BigInt(storageQuota)

    const user = await prisma.user.update({ where: { id }, data: updateData })

    await prisma.auditLog.create({
      data: { userId: admin.id, action: 'UPDATE_USER', entity: 'User', entityId: id, metadata: updateData },
    })

    return NextResponse.json({ user })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (err.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
