
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

const LIMIT = 20

function buildUserSearch(search: string): Prisma.UserWhereInput {
  if (!search) return {}

const normalizedSearch = search.toLowerCase().trim()

// Treat "super admin" as one search term.
const terms = search
  .toLowerCase()
  .trim()
  .replace(/\bsuper[\s_-]+admin\b/g, 'superadmin')
  .split(/\s+/)
  .filter(Boolean)

  const conditions: Prisma.UserWhereInput[] = terms.map((term) => {
    const matches: Prisma.UserWhereInput[] = [
      {
        name: {
          contains: term,
          mode: 'insensitive',
        },
      },
      {
        email: {
          contains: term,
          mode: 'insensitive',
        },
      },
      {
        username: {
          contains: term,
          mode: 'insensitive',
        },
      },
    ]

// Search account roles.
if (['user', 'member'].includes(term)) {
  matches.push({ role: 'USER' })
}

if (['admin', 'administrator'].includes(term)) {
  matches.push({
    role: {
      in: ['ADMIN', 'SUPER_ADMIN'],
    },
  })
}

if (
  ['super', 'superadmin', 'super_admin'].includes(
    term.replace(/[\s_-]/g, '')
  )
) {
  matches.push({ role: 'SUPER_ADMIN' })
}
    // Search account status.
    if (['active', 'activated'].includes(term)) {
      matches.push({ isActive: true })
    }

    if (['suspended', 'inactive', 'disabled'].includes(term)) {
      matches.push({ isActive: false })
    }

    // Search email verification status.
    if (['verified', 'confirmed'].includes(term)) {
      matches.push({
        emailVerified: { not: null },
      })
    }

    if (['unverified', 'unconfirmed'].includes(term)) {
      matches.push({
        emailVerified: null,
      })
    }

    return { OR: matches }
  })
if (terms.join(' ').includes('super admin')) {
  conditions.push({
    role: 'SUPER_ADMIN',
  })
}
  // Every search word must match at least one searchable field.
  return {
    AND: conditions,
  }
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(req.url)

    const requestedPage = Number.parseInt(
      searchParams.get('page') ?? '1',
      10
    )

    const page =
      Number.isFinite(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1

    const skip = (page - 1) * LIMIT
    const search = (searchParams.get('search') ?? '').trim()

    const where = buildUserSearch(search)

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: LIMIT,
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          role: true,
          isActive: true,
          emailVerified: true,
          storageUsed: true,
          storageQuota: true,
          createdAt: true,
          lastLoginAt: true,
        },
      }),

      prisma.user.count({ where }),
    ])

    return NextResponse.json(
      {
        users: users.map((user) => ({
          ...user,
          storageUsed: user.storageUsed.toString(),
          storageQuota: user.storageQuota.toString(),
        })),
        total,
        page,
        pages: Math.max(1, Math.ceil(total / LIMIT)),
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    )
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

    console.error('[admin users GET]', err)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
