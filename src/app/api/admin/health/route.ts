
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { checkSupabaseStorage } from '@/lib/supabase-health'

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

    const storage = await checkSupabaseStorage()
    const databaseOperational = database === 'Connected'
    const status = databaseOperational && storage.status === 'healthy'
      ? 'Operational'
      : 'Degraded'

    return NextResponse.json({
      status,
      database,
      storage,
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
