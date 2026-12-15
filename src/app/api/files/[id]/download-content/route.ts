
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { Readable } from 'node:stream'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { downloadGoogleDriveFile } from '@/lib/google/drive'

import {
  getFamilyFileAccess,
  canViewFamilyResource,
  getDirectFileAccess,
  canViewDirectResource,
} from '@/lib/family-permissions'

export const runtime = 'nodejs'

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const { id } = await params

    if (!id) {
      return jsonError('File ID is required.', 400)
    }

    const preview =
      req.nextUrl.searchParams.get('preview') === '1'

    const file = await prisma.file.findUnique({
      where: { id },
    })

    if (
      !file ||
      file.status !== 'ACTIVE' ||
      !file.uploadCompletedAt ||
      file.storageProvider !== 'GOOGLE_DRIVE'
    ) {
      return jsonError('File not found.', 404)
    }

    // The original owner has access to their own active file.
    if (file.userId !== user.id) {
      const [familyAccess, directAccess] = await Promise.all([
        getFamilyFileAccess(file.id, user.id),
        getDirectFileAccess(file.id, user.id),
      ])

      const hasFamilyAccess =
        canViewFamilyResource(familyAccess)

      const hasDirectAccess =
        canViewDirectResource(directAccess)

      if (!hasFamilyAccess && !hasDirectAccess) {
        return jsonError('Access denied.', 403)
      }
    }

    // Always use the original owner's Google Drive connection.
    const driveStream = await downloadGoogleDriveFile(
      file.userId,
      file.storageKey
    )

    const responseStream = Readable.toWeb(
      driveStream
    ) as ReadableStream<Uint8Array>

    // Prevent unsafe characters in the fallback filename.
    const filename = (file.originalName || 'download')
      .replace(/[\r\n\0]/g, '_')
      .slice(0, 255)

    const fallbackFilename = filename
      .replace(/[^\x20-\x7E]/g, '_')
      .replace(/["\\]/g, '_')

    const disposition = preview ? 'inline' : 'attachment'

    const headers = new Headers({
      'Content-Type':
        file.mimeType || 'application/octet-stream',

      'Content-Disposition':
        `${disposition}; filename="${fallbackFilename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,

      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    })

    if (file.size > BigInt(0)) {
      headers.set('Content-Length', file.size.toString())
    }

    return new NextResponse(responseStream, {
      status: 200,
      headers,
    })
  } catch (err) {
    if (
      err instanceof Error &&
      err.message === 'UNAUTHORIZED'
    ) {
      return jsonError('Authentication required.', 401)
    }

    console.error('[Google Drive file download]', err)

    return jsonError(
      'Unable to download file from Google Drive.',
      500
    )
  }
}
