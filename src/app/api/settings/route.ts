

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const settingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  notifyUploads: z.boolean().optional(),
  notifyFamily: z.boolean().optional(),
  notifyStorage: z.boolean().optional(),
  notifySecurity: z.boolean().optional(),
  storageProvider: z.enum(['SUPABASE', 'GOOGLE_DRIVE']).optional(),
})

// Google Drive is the default for newly created settings.
// Existing users' saved preferences are never overwritten by GET.
const defaultSettings = {
  theme: 'system',
  notifyUploads: true,
  notifyFamily: true,
  notifyStorage: true,
  notifySecurity: true,
  storageProvider: 'GOOGLE_DRIVE' as const,
}

const GOOGLE_DRIVE_REQUIRED_SCOPE =
  'https://www.googleapis.com/auth/drive.file'

function jsonError(message: string, status: number, code?: string) {
  return NextResponse.json(
    {
      error: message,
      ...(code ? { code } : {}),
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  )
}

export async function GET() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const settings = await prisma.userSettings.upsert({
      where: {
        userId: user.id,
      },
      create: {
        userId: user.id,
        ...defaultSettings,
      },
      // Do not overwrite existing user preferences.
      update: {},
    })

    return NextResponse.json(
      { settings },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return jsonError('Authentication required.', 401)
    }

    console.error('[Settings GET]', error)

    return jsonError('Internal server error.', 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    let body: unknown

    try {
      body = await req.json()
    } catch {
      return jsonError('Invalid JSON request body.', 400)
    }

    const parsed = settingsSchema.safeParse(body)

    if (
      !parsed.success ||
      Object.keys(parsed.data ?? {}).length === 0
    ) {
      return jsonError('Invalid settings input.', 400)
    }

    // Google Drive must be connected before it can be selected.
    if (parsed.data.storageProvider === 'GOOGLE_DRIVE') {
      const connection = await prisma.googleDriveConnection.findUnique({
        where: {
          userId: user.id,
        },
        select: {
          id: true,
          scopes: true,
        },
      })

      if (!connection) {
        return jsonError(
          'Connect your Google Drive account before selecting it as your storage provider.',
          409,
          'GOOGLE_DRIVE_NOT_CONNECTED'
        )
      }

      if (!connection.scopes.includes(GOOGLE_DRIVE_REQUIRED_SCOPE)) {
        return jsonError(
          'Your Google Drive connection does not have the required permission. Please reconnect Google Drive.',
          409,
          'GOOGLE_DRIVE_SCOPE_MISSING'
        )
      }
    }

    const settings = await prisma.userSettings.upsert({
      where: {
        userId: user.id,
      },
      create: {
        userId: user.id,
        ...defaultSettings,
        ...parsed.data,
      },
      // Only update fields supplied by the user.
      update: parsed.data,
    })

    return NextResponse.json(
      {
        settings,
        message: 'Settings saved successfully.',
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return jsonError('Authentication required.', 401)
    }

    console.error('[Settings PATCH]', error)

    return jsonError('Internal server error.', 500)
  }
}
