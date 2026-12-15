
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

type Context = {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, { params }: Context) {
  try {
    await requireAdmin()
    const { id } = await params

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        avatarUrl: true,
        role: true,
        isActive: true,
        emailVerified: true,
        storageUsed: true,
        storageQuota: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
        _count: {
          select: {
            files: true,
            folders: true,
            notifications: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({
      user: {
        ...user,
        storageUsed: user.storageUsed.toString(),
        storageQuota: user.storageQuota.toString(),
      },
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : ''

    if (message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    if (message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    console.error('[admin user GET]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}


export async function PATCH(req: NextRequest, { params }: Context) {
  try {
    const admin = await requireAdmin()

    const forwardedFor = req.headers.get('x-forwarded-for')
const ipAddress =
  req.headers.get('x-real-ip') ??
  forwardedFor?.split(',')[0]?.trim() ??
  null
    const { id } = await params
    const body = await req.json()

    if (id === admin.id) {
      return NextResponse.json(
        { error: 'You cannot modify your own admin account here.' },
        { status: 400 }
      )
    }

    const updateData: {
      isActive?: boolean
      role?: 'USER' | 'ADMIN'
      storageQuota?: bigint
    } = {}

    if (typeof body.isActive === 'boolean') {
      updateData.isActive = body.isActive
    }

    if (body.role !== undefined) {
      if (!['USER', 'ADMIN'].includes(body.role)) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
      }
      updateData.role = body.role
    }

    if (body.storageQuota !== undefined) {
      const quota = String(body.storageQuota)

      if (!/^\d+$/.test(quota) || BigInt(quota) <= BigInt(0)) {
        return NextResponse.json(
          { error: 'Invalid storage quota' },
          { status: 400 }
        )
      }

      updateData.storageQuota = BigInt(quota)
    }

    const fields = Object.keys(updateData)

    if (fields.length !== 1) {
      return NextResponse.json(
        { error: 'Provide exactly one change at a time.' },
        { status: 400 }
      )
    }

    const result = await prisma.$transaction(async tx => {
      const existingUser = await tx.user.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          storageQuota: true,
        },
      })

      if (!existingUser) {
        throw new Error('USER_NOT_FOUND')
      }

      const updatedUser = await tx.user.update({
        where: { id },
        data: updateData,
      })

      let action = 'UPDATE_USER'
      let detail = ''

      if (updateData.storageQuota !== undefined) {
        action = 'CHANGE_QUOTA'
        const quotaGB =
          Number(updateData.storageQuota) / (1024 ** 3)

        detail = `Changed quota for ${existingUser.email} to ${quotaGB.toFixed(1)} GB`
      } else if (updateData.role !== undefined) {
        action = 'ASSIGN_ROLE'
        detail = updateData.role === 'ADMIN'
          ? `Promoted ${existingUser.email} to ADMIN`
          : `Changed ${existingUser.email} role from ${existingUser.role} to USER`
      } else if (updateData.isActive !== undefined) {
        action = 'UPDATE_USER'
        detail = updateData.isActive
          ? `Activated user ${existingUser.email}`
          : `Suspended user ${existingUser.email}`
      }

      await tx.auditLog.create({
        data: {
          userId: admin.id,
          ipAddress,
          action,
          entity: 'User',
          entityId: id,
          metadata: {
            detail,
            targetEmail: existingUser.email,
            targetName: existingUser.name,
            previousRole: existingUser.role,
            newRole: updateData.role ?? null,
            previousActive: existingUser.isActive,
            newActive: updateData.isActive ?? null,
            previousQuota: existingUser.storageQuota.toString(),
            newQuota: updateData.storageQuota?.toString() ?? null,
          },
        },
      })

      return updatedUser
    })

    return NextResponse.json({
      user: {
        ...result,
        storageUsed: result.storageUsed.toString(),
        storageQuota: result.storageQuota.toString(),
      },
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : ''

    if (message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    if (message === 'FORBIDDEN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    if (message === 'USER_NOT_FOUND') {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      err.code === 'P2025'
    ) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    console.error('[admin user PATCH]', err)

    return NextResponse.json(
      { error: 'Unable to update user' },
      { status: 500 }
    )
  }
}
