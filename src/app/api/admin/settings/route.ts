
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

function authResponse(error: unknown) {
  if (error instanceof Error && error.message === 'UNAUTHORIZED') {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }
  if (error instanceof Error && error.message === 'FORBIDDEN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }
  return null
}

export async function GET() {
  try {
    await requireAdmin()

    let settings = await prisma.siteSettings.findFirst()

    if (!settings) {
      settings = await prisma.siteSettings.create({ data: {} })
    }

    return NextResponse.json({
      settings: {
        ...settings,
        maxFileSizeBytes: settings.maxFileSizeBytes.toString(),
        defaultQuotaBytes: settings.defaultQuotaBytes.toString(),
      },
    })
  } catch (error) {
    const response = authResponse(error)
    if (response) return response

    console.error('[admin settings GET]', error)
    return NextResponse.json({ error: 'Unable to load settings' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin()

    const body = await req.json()

    if (
      typeof body.maintenanceMode !== 'boolean' ||
      !Array.isArray(body.allowedMimeTypes) ||
      !body.allowedMimeTypes.every(
        (item: unknown) => typeof item === 'string' && item.length <= 150
      )
    ) {
      return NextResponse.json({ error: 'Invalid settings data' }, { status: 400 })
    }

    const maxFileSizeBytes = BigInt(body.maxFileSizeBytes)
    const defaultQuotaBytes = BigInt(body.defaultQuotaBytes)

if (
  maxFileSizeBytes < BigInt(1) ||
  maxFileSizeBytes > BigInt('10737418240') ||
  defaultQuotaBytes < BigInt(1) ||
  defaultQuotaBytes > BigInt('1099511627776')
) {
      return NextResponse.json({ error: 'File size or quota is outside the allowed range' }, { status: 400 })
    }

    const current = await prisma.siteSettings.findFirst()

    const data = {
      maintenanceMode: body.maintenanceMode,
      maxFileSizeBytes,
      allowedMimeTypes: body.allowedMimeTypes,
      defaultQuotaBytes,
    }

    const settings = current
      ? await prisma.siteSettings.update({ where: { id: current.id }, data })
      : await prisma.siteSettings.create({ data })

    return NextResponse.json({
      success: true,
      settings: {
        ...settings,
        maxFileSizeBytes: settings.maxFileSizeBytes.toString(),
        defaultQuotaBytes: settings.defaultQuotaBytes.toString(),
      },
    })
  } catch (error) {
    const response = authResponse(error)
    if (response) return response

    console.error('[admin settings PATCH]', error)
    return NextResponse.json({ error: 'Unable to save settings' }, { status: 500 })
  }
}
