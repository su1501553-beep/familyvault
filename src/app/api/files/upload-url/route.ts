

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { generateStorageKey } from '@/lib/supabase-storage'
import { GOOGLE_DRIVE_SCOPE } from '@/lib/google/oauth'

import {
  getFamilyFolderAccess,
  canContributeToFamilyResource,
  getDirectFolderAccess,
  canContributeToDirectResource,
} from '@/lib/family-permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const schema = z.object({
  filename: z.string().trim().min(1).max(255),
  contentType: z.string().trim().min(1).max(255),
  size: z.number().int().safe().positive(),
  folderId: z.string().trim().min(1).optional(),
})

const MAX_FILE_SIZE = 50 * 1024 * 1024

// Keep this consistent with the upload-completion route.
const BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET || 'familyvault-files'

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  )
}

export async function POST(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    // Parse request body.
    let body: unknown

    try {
      body = await req.json()
    } catch {
      return jsonError('Invalid request body.', 400)
    }

    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return jsonError('Invalid upload information.', 400)
    }

    const {
      filename,
      contentType,
      size,
      folderId,
    } = parsed.data

    // Enforce the upload size limit.
    if (size > MAX_FILE_SIZE) {
      return jsonError(
        'File exceeds the 50 MB upload limit.',
        413
      )
    }

    // Sanitize filename.
    const safeFilename = filename
      .replace(/[\\/\0-\x1F\x7F]/g, '_')
      .trim()

    if (
      !safeFilename ||
      safeFilename === '.' ||
      safeFilename === '..' ||
      safeFilename.length > 255
    ) {
      return jsonError('Invalid filename.', 400)
    }

    // Normalize and validate MIME type.
    const normalizedContentType = contentType
      .split(';')[0]
      .trim()
      .toLowerCase()

    if (
      !/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(
        normalizedContentType
      )
    ) {
      return jsonError('Invalid content type.', 400)
    }

    // Enforce administrator-approved file types.
const siteSettings = await prisma.siteSettings.findFirst({
  select: {
    allowedMimeTypes: true,
  },
})

if (
  !siteSettings ||
  !siteSettings.allowedMimeTypes.includes(normalizedContentType)
) {
  return jsonError(
    'This file type is not allowed by the administrator.',
    415
  )
}

    let targetFamilyId: string | null = null

    // Verify destination folder and permissions.
    if (folderId) {
      const folder = await prisma.folder.findUnique({
        where: {
          id: folderId,
        },
        select: {
          id: true,
          userId: true,
          familyId: true,
        },
      })

      if (!folder) {
        return jsonError('Folder not found.', 404)
      }

      if (folder.userId !== user.id) {
        const [familyAccess, directAccess] =
          await Promise.all([
            getFamilyFolderAccess(folder.id, user.id),
            getDirectFolderAccess(folder.id, user.id),
          ])

        const canUploadToFamily =
          canContributeToFamilyResource(familyAccess)

        const canUploadDirectly =
          canContributeToDirectResource(directAccess)

        if (!canUploadToFamily && !canUploadDirectly) {
          return jsonError(
            'You do not have permission to upload into this folder.',
            403
          )
        }

        targetFamilyId =
          familyAccess?.familyId ?? folder.familyId
      } else {
        targetFamilyId = folder.familyId
      }
    }

    // Check storage quota using BigInt.
    const requestedSize = BigInt(size)

    const available =
      user.storageQuota - user.storageUsed

    if (available < requestedSize) {
      return jsonError('Storage quota exceeded.', 413)
    }

    // Read selected storage provider.
    const userSettings =
      await prisma.userSettings.findUnique({
        where: {
          userId: user.id,
        },
        select: {
          storageProvider: true,
        },
      })

   const provider =
  userSettings?.storageProvider ?? 'GOOGLE_DRIVE'

    // Google Drive connection validation.
    if (provider === 'GOOGLE_DRIVE') {
      const connection =
        await prisma.googleDriveConnection.findUnique({
          where: {
            userId: user.id,
          },
          select: {
            id: true,
            scopes: true,
          },
        })

      if (!connection) {
        return NextResponse.json(
          {
            error:
              'Connect Google Drive before uploading files.',
            code: 'GOOGLE_DRIVE_NOT_CONNECTED',
          },
          {
            status: 409,
            headers: {
              'Cache-Control': 'no-store',
            },
          }
        )
      }

      if (!connection.scopes.includes(GOOGLE_DRIVE_SCOPE)) {
        return NextResponse.json(
          {
            error:
              'Reconnect Google Drive to grant the required permission.',
            code: 'GOOGLE_DRIVE_SCOPE_MISSING',
          },
          {
            status: 409,
            headers: {
              'Cache-Control': 'no-store',
            },
          }
        )
      }

      // The client continues through the Google Drive upload flow.
      // This route intentionally does not create a File record.
      return NextResponse.json(
        {
          success: true,
          provider: 'GOOGLE_DRIVE',
          filename: safeFilename,
          contentType: normalizedContentType,
          size,
          folderId: folderId ?? null,
          familyId: targetFamilyId,
        },
        {
          headers: {
            'Cache-Control': 'no-store',
          },
        }
      )
    }

    if (provider !== 'SUPABASE') {
      return jsonError('Unsupported storage provider.', 400)
    }

    // Generate a unique Supabase storage key.
    const storageKey = generateStorageKey(
      user.id,
      safeFilename
    )

    // Generate signed upload URL.
    const {
      data: signedUpload,
      error: storageError,
    } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUploadUrl(storageKey)

    if (storageError || !signedUpload) {
      console.error(
        '[upload-url] Supabase signed URL error:',
        storageError
      )

      return jsonError(
        'Could not prepare Supabase upload.',
        500
      )
    }

    // Create the pending file record.
    let file

    try {
      file = await prisma.file.create({
        data: {
          name: safeFilename,
          originalName: safeFilename,
          mimeType: normalizedContentType,
          size: requestedSize,
          storageKey,
          storageProvider: 'SUPABASE',
          userId: user.id,
          folderId: folderId ?? null,
          familyId: targetFamilyId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
        },
      })
    } catch (dbError) {
      console.error(
        '[upload-url] Database error:',
        dbError
      )

      // Remove the unused storage object if possible.
      try {
        await supabaseAdmin.storage
          .from(BUCKET)
          .remove([storageKey])
      } catch (cleanupError) {
        console.error(
          '[upload-url] Storage cleanup error:',
          cleanupError
        )
      }

      return jsonError(
        'Could not create the file record.',
        500
      )
    }

    return NextResponse.json(
      {
        success: true,
        provider: 'SUPABASE',
        fileId: file.id,
        storageKey,
        path: signedUpload.path,
        token: signedUpload.token,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    )
  } catch (err) {
    if (
      err instanceof Error &&
      err.message === 'UNAUTHORIZED'
    ) {
      return jsonError(
        'Authentication required.',
        401
      )
    }

    console.error('[upload-url]', err)

    return jsonError(
      'Internal server error.',
      500
    )
  }
}
