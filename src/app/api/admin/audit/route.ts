
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

function authError(err: unknown) {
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

  return null
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(req.url)
    const page = Math.max(1, Number(searchParams.get('page') ?? 1) || 1)
    const limit = 20
    const search = (searchParams.get('search') ?? '').trim()
    const action = (searchParams.get('action') ?? '').trim()

    const where = {
      ...(action ? { action } : {}),
      ...(search
        ? {
            OR: [
              { action: { contains: search, mode: 'insensitive' as const } },
              { entity: { contains: search, mode: 'insensitive' as const } },
              { entityId: { contains: search, mode: 'insensitive' as const } },
              {
                user: {
                  is: {
                    email: { contains: search, mode: 'insensitive' as const },
                  },
                },
              },
            ],
          }
        : {}),
    }

    const [logs, total, actions] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          action: true,
          entity: true,
          entityId: true,
          metadata: true,
          createdAt: true,
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        distinct: ['action'],
        select: { action: true },
        orderBy: { action: 'asc' },
      }),
    ])

    return NextResponse.json({
      logs,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      actions: actions.map(item => item.action),
    })
  } catch (err) {
    const response = authError(err)
    if (response) return response

    console.error('[admin audit GET]', err)

    return NextResponse.json(
      { error: 'Unable to load audit logs' },
      { status: 500 }
    )
  }
}
