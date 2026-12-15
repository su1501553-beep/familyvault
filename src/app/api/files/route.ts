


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
// File category detection
function getFileCategory(file: {
  name: string
  originalName: string
  mimeType: string
}) {
  const filename = (file.originalName || file.name).toLowerCase()
  const mime = (file.mimeType || '').toLowerCase()

  if (/\.(zip|rar|7z|tar|gz|tgz|bz2|xz)$/i.test(filename)) {
    return 'archives'
  }

  if (/\.(jpg|jpeg|png|gif|webp|svg|bmp|heic|heif|tif|tiff|ico)$/i.test(filename) || mime.startsWith('image/')) {
    return 'images'
  }

  if (/\.(mp4|mov|avi|mkv|webm|mpeg|mpg|3gp|m4v|wmv)$/i.test(filename) || mime.startsWith('video/')) {
    return 'videos'
  }

  if (/\.(mp3|wav|aac|m4a|flac|ogg|wma|opus|aiff)$/i.test(filename) || mime.startsWith('audio/')) {
    return 'audio'
  }

  if (
    /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf|csv|odt|ods|odp|md|json|xml|html|htm)$/i.test(filename) ||
    mime.startsWith('text/') ||
    /pdf|word|excel|spreadsheet|powerpoint|presentation|opendocument/i.test(mime)
  ) {
    return 'documents'
  }

  return 'other'
}

// GET: Retrieve the current user's active files.
export async function GET(request: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const category = request.nextUrl.searchParams.get('category')?.toLowerCase()

    const files = await prisma.file.findMany({
      where: {
        userId: user.id,
        status: 'ACTIVE',
        uploadCompletedAt: { not: null },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    })

    const filteredFiles =
      category && category !== 'all'
        ? files.filter((file) => {
            const fileCategory = getFileCategory(file)

            return fileCategory === category
          })
        : files

    return NextResponse.json(
      {
        success: true,
        files: filteredFiles.map((file) => ({
          ...file,
          size: file.size.toString(),
        })),
        total: filteredFiles.length,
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
      return jsonError('Authentication required.', 401)
    }

    console.error('[files GET]', err)

    return jsonError('Could not load files.', 500)
  }
}
// POST: Prepare a file upload.
export async function POST(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    // 1. Parse request body.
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

    // 2. Enforce the upload size limit.
    if (size > MAX_FILE_SIZE) {
      return jsonError(
        'File exceeds the 50 MB upload limit.',
        413
      )
    }

    // 3. Sanitize filename.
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

    // 4. Normalize and validate MIME type.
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

    let targetFamilyId: string | null = null

    // 5. Verify destination folder and permissions.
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

    // 6. Check storage quota using BigInt.
    const requestedSize = BigInt(size)

    const available =
      user.storageQuota - user.storageUsed

    if (available < requestedSize) {
      return jsonError('Storage quota exceeded.', 413)
    }

    // 7. Read the user's selected storage provider.
    const userSettings =
      await prisma.userSettings.findUnique({
        where: {
          userId: user.id,
        },
        select: {
          storageProvider: true,
        },
      })

    // Google Drive is the fallback for missing settings.
    // Existing saved provider preferences are preserved.
    const provider =
      userSettings?.storageProvider ?? 'GOOGLE_DRIVE'

    // 8. Google Drive connection validation.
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

    // 9. Supabase alternative.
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

    // 10. Create the pending Supabase file record.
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

    // 11. Return Supabase upload information.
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
