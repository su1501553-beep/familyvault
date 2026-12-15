

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { supabaseAdmin } from '@/lib/supabase-admin'

import {
  getFamilyFileAccess,
  canViewFamilyResource,
  getDirectFileAccess,
  canViewDirectResource,
} from '@/lib/family-permissions'

export const runtime = 'nodejs'

const BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET || 'familyvault-files'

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
      !file.uploadCompletedAt
    ) {
      return jsonError('File not found.', 404)
    }

    // The original file owner always has access.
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

    // Google Drive uses a separate authenticated content endpoint.
    if (file.storageProvider === 'GOOGLE_DRIVE') {
      const downloadUrl = new URL(
        `/api/files/${encodeURIComponent(file.id)}/download-content`,
        req.nextUrl.origin
      )

      if (preview) {
        downloadUrl.searchParams.set('preview', '1')
      }

      return NextResponse.json({
        url: downloadUrl.toString(),
        filename: file.originalName,
      })
    }

    if (file.storageProvider !== 'SUPABASE') {
      return jsonError('Unsupported storage provider.', 400)
    }

    if (!file.storageKey) {
      return jsonError('File storage path is missing.', 404)
    }

    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(file.storageKey, 300, {
        download: preview ? false : file.originalName,
      })

    if (error || !data?.signedUrl) {
      console.error('[Supabase file access]', error)

      return jsonError('File not found in storage.', 404)
    }

    return NextResponse.json({
      url: data.signedUrl,
      filename: file.originalName,
    })
  } catch (err) {
    if (
      err instanceof Error &&
      err.message === 'UNAUTHORIZED'
    ) {
      return jsonError('Authentication required.', 401)
    }

    console.error('[file access]', err)

    return jsonError('Internal server error.', 500)
  }
}
