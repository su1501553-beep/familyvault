

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { getGoogleDriveFileMetadata } from '@/lib/google/drive'
import { notifyAdmins } from '@/lib/admin-notifications'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET || 'familyvault-files'

const schema = z.object({
  fileId: z.string().trim().min(1),
})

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

    // 1. Validate request body.
    let body: unknown

    try {
      body = await req.json()
    } catch {
      return jsonError('Invalid request body.', 400)
    }

    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return jsonError('Valid fileId is required.', 400)
    }

    // 2. Find the user's active file.
    const file = await prisma.file.findFirst({
      where: {
        id: parsed.data.fileId,
        userId: user.id,
        status: 'ACTIVE',
      },
    })

    if (!file) {
      return jsonError('File not found.', 404)
    }

    // 3. Prevent duplicate completion.
    if (file.uploadCompletedAt) {
      return NextResponse.json({
        success: true,
        message: 'Upload already completed.',
      })
    }
// 3.1 Enforce the latest administrator-approved file types.
const siteSettings = await prisma.siteSettings.findFirst({
  select: {
    allowedMimeTypes: true,
  },
})

if (
  !siteSettings ||
  !siteSettings.allowedMimeTypes.includes(
    file.mimeType.split(';')[0].trim().toLowerCase()
  )
) {
  return jsonError(
    'This file type is no longer allowed by the administrator.',
    415
  )
}
    // 4. Verify the uploaded object.
    if (file.storageProvider === 'SUPABASE') {
      const parts = file.storageKey.split('/')
      const objectName = parts.pop()

      if (!objectName || parts.length === 0) {
        return jsonError(
          'Invalid Supabase storage path.',
          400
        )
      }

      const folderPath = parts.join('/')

      const {
        data: objects,
        error: storageError,
      } = await supabaseAdmin.storage
        .from(BUCKET)
        .list(folderPath, {
          search: objectName,
          limit: 100,
          offset: 0,
        })

      if (storageError) {
        console.error(
          '[Supabase upload verification]',
          storageError
        )

        return jsonError(
          'Could not verify uploaded file in Supabase Storage.',
          502
        )
      }

      const uploadedObject = objects?.find(
        (object) => object.name === objectName
      )

      if (!uploadedObject) {
        return jsonError(
          'File not found in Supabase Storage.',
          404
        )
      }

 // Require valid uploaded size metadata.
const metadataSize = uploadedObject.metadata?.size

if (metadataSize === undefined || metadataSize === null) {
  return jsonError(
    'Supabase did not return the uploaded file size.',
    502
  )
}

const actualSize = Number(metadataSize)

if (
  !Number.isSafeInteger(actualSize) ||
  actualSize < 0 ||
  BigInt(actualSize) !== file.size
) {
  return jsonError(
    'Uploaded file size does not match the expected size.',
    409
  )
}
    } else if (file.storageProvider === 'GOOGLE_DRIVE') {
      let driveFile

      try {
        driveFile = await getGoogleDriveFileMetadata(
          user.id,
          file.storageKey
        )
      } catch (verificationError) {
        console.error(
          '[Google Drive upload verification]',
          verificationError
        )

        return jsonError(
          'Could not verify uploaded file in Google Drive.',
          502
        )
      }

      if (!driveFile) {
        return jsonError(
          'File not found in Google Drive.',
          404
        )
      }

    if (
  driveFile.size === undefined ||
  driveFile.size === null
) {
  return jsonError(
    'Google Drive did not return the uploaded file size.',
    502
  )
}

let actualSize: bigint

try {
  actualSize = BigInt(driveFile.size)
} catch {
  return jsonError(
    'Google Drive returned invalid file metadata.',
    502
  )
}

if (actualSize !== file.size) {
  return jsonError(
    'Google Drive file size does not match the uploaded file.',
    409
  )
}
    } else {
      return jsonError(
        'Unsupported storage provider.',
        400
      )
    }

    // 5. Complete upload exactly once and enforce quota.
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.file.updateMany({
        where: {
          id: file.id,
          userId: user.id,
          status: 'ACTIVE',
          uploadCompletedAt: null,
        },
        data: {
          uploadCompletedAt: new Date(),
        },
      })

      // Another request already completed this upload.
      if (updated.count === 0) {
        return false
      }

      // Get the latest quota information.
      const currentUser = await tx.user.findUnique({
        where: {
          id: user.id,
        },
        select: {
          storageUsed: true,
          storageQuota: true,
        },
      })

      if (!currentUser) {
        throw new Error('UPLOAD_USER_NOT_FOUND')
      }

      // Atomically enforce quota while increasing usage.
      // Including storageQuota prevents using a stale quota value.
      const storageUpdate = await tx.user.updateMany({
        where: {
          id: user.id,
          storageQuota: currentUser.storageQuota,
          storageUsed: {
            lte: currentUser.storageQuota - file.size,
          },
        },
        data: {
          storageUsed: {
            increment: file.size,
          },
        },
      })

      // Throwing rolls back the file completion timestamp too.
      if (storageUpdate.count === 0) {
        throw new Error('UPLOAD_QUOTA_EXCEEDED')
      }

      // Read updated storage usage.
      const updatedUser = await tx.user.findUnique({
        where: {
          id: user.id,
        },
        select: {
          storageUsed: true,
          storageQuota: true,
        },
      })

      if (!updatedUser) {
        throw new Error('UPLOAD_USER_NOT_FOUND')
      }

      // Notify the uploading user.
      await tx.notification.create({
        data: {
          userId: user.id,
          type: 'UPLOAD_COMPLETE',
          title: 'Upload Complete',
          message: `"${file.name}" was uploaded successfully.`,
        },
      })

      // Notify the user when storage exceeds 90%.
      if (
        updatedUser.storageQuota > BigInt(0) &&
        updatedUser.storageUsed * BigInt(100) >
          updatedUser.storageQuota * BigInt(90)
      ) {
        await tx.notification.create({
          data: {
            userId: user.id,
            type: 'STORAGE_WARNING',
            title: 'Storage Warning',
            message:
              'You are using over 90% of your storage quota.',
          },
        })
      }

      return true
    })

    // 6. Notify administrators after successful completion.
    // Admin notification failure must not undo the upload.
    if (result) {
      try {
        await notifyAdmins({
          type: 'UPLOAD_COMPLETE',
          title: 'New File Uploaded',
          message: `${user.name} uploaded "${file.name}" successfully.`,
          link: '/admin/storage',
        })
      } catch (notificationError) {
        console.error(
          '[admin-upload-notification]',
          notificationError
        )
      }
    }

    // 7. Return completion result.
    return NextResponse.json({
      success: true,
      message: result
        ? 'Upload completed successfully.'
        : 'Upload already completed.',
    })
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

    if (
      err instanceof Error &&
      err.message === 'UPLOAD_QUOTA_EXCEEDED'
    ) {
      return jsonError(
        'Storage quota exceeded. Please free up some storage before uploading more files.',
        413
      )
    }

    console.error('[upload-complete]', err)

    return jsonError(
      'Internal server error.',
      500
    )
  }
}
