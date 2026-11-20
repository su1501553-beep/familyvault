
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    await requireAdmin()

    const checkedAt = new Date()
    let database: 'Connected' | 'Disconnected' = 'Connected'

    try {
      await prisma.$queryRaw`SELECT 1`
    } catch {
      database = 'Disconnected'
    }

    return NextResponse.json({
      status: database === 'Connected' ? 'Operational' : 'Degraded',
      database,
      application: 'Running',
      environment: process.env.NODE_ENV ?? 'unknown',
      uptimeSeconds: Math.floor(process.uptime()),
      checkedAt: checkedAt.toISOString(),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    console.error('[admin health]', error)
    return NextResponse.json({ error: 'Unable to check system health' }, { status: 500 })
  }
}
