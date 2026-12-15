

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

import {
  uploadGoogleDriveFile,
  deleteGoogleDriveFile,
} from '@/lib/google/drive'

import {
  getFamilyFolderAccess,
  canContributeToFamilyResource,
  getDirectFolderAccess,
  canContributeToDirectResource,
} from '@/lib/family-permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_FILE_SIZE = 50 * 1024 * 1024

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
    // 1. Authenticate the user.
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    // 2. Confirm Google Drive is the selected provider.
    const settings = await prisma.userSettings.findUnique({
      where: {
        userId: user.id,
      },
      select: {
        storageProvider: true,
      },
    })

const selectedProvider =
  settings?.storageProvider ?? 'GOOGLE_DRIVE'

if (selectedProvider !== 'GOOGLE_DRIVE') {
  return jsonError(
    'Google Drive is not your selected storage provider.',
    409
  )
}
    // 3. Read the uploaded file.
    let formData: FormData

    try {
      formData = await req.formData()
    } catch {
      return jsonError('Invalid upload request.', 400)
    }

    const file = formData.get('file')
    const folderIdValue = formData.get('folderId')

    if (!(file instanceof File)) {
      return jsonError('Please provide a valid file.', 400)
    }

    const folderId =
      typeof folderIdValue === 'string' &&
      folderIdValue.trim()
        ? folderIdValue.trim()
        : null

    if (!file.name.trim() || file.size <= 0) {
      return jsonError(
        'The selected file is empty or invalid.',
        400
      )
    }

    if (
      !Number.isSafeInteger(file.size) ||
      file.size > MAX_FILE_SIZE
    ) {
      return jsonError(
        'File exceeds the 50 MB upload limit.',
        413
      )
    }

    // 4. Sanitize the filename.
    const safeFilename = file.name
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

    // 5. Validate the MIME type.
    const contentType = (
      file.type || 'application/octet-stream'
    )
      .split(';')[0]
      .trim()
      .toLowerCase()

    if (
      !/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(
        contentType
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
  !siteSettings.allowedMimeTypes.includes(contentType)
) {
  return jsonError(
    'This file type is not allowed by the administrator.',
    415
  )
}
    // 6. Verify folder permissions.
    let targetFamilyId: string | null = null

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

    // 7. Check the latest storage quota.
    const currentUser = await prisma.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        storageQuota: true,
        storageUsed: true,
      },
    })

    if (!currentUser) {
      return jsonError('User account not found.', 404)
    }

    const requestedSize = BigInt(file.size)

    const available =
      currentUser.storageQuota - currentUser.storageUsed

    if (available < requestedSize) {
      return jsonError('Storage quota exceeded.', 413)
    }

    // 8. Upload the actual file to Google Drive.
    const buffer = Buffer.from(await file.arrayBuffer())

    const driveFile = await uploadGoogleDriveFile(user.id, {
      name: safeFilename,
      mimeType: contentType,
      content: buffer,
    })

    if (!driveFile?.id) {
      throw new Error(
        'Google Drive did not return a file ID.'
      )
    }

    // 9. Create the FamilyVault database record.
    let savedFile

    try {
      savedFile = await prisma.file.create({
        data: {
          name: safeFilename,
          originalName: safeFilename,
          mimeType: contentType,
          size: requestedSize,
          storageKey: driveFile.id,
          storageProvider: 'GOOGLE_DRIVE',
          userId: user.id,
          folderId,
          familyId: targetFamilyId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          size: true,
          storageProvider: true,
        },
      })
    } catch (dbError) {
      console.error(
        '[Google Drive file record creation]',
        dbError
      )

      // Clean up the Drive object if database creation fails.
      try {
        await deleteGoogleDriveFile(
          user.id,
          driveFile.id
        )
      } catch (cleanupError) {
        console.error(
          '[Google Drive upload cleanup]',
          cleanupError
        )
      }

      return jsonError(
        'Could not save the uploaded file record.',
        500
      )
    }

    // 10. Return the FamilyVault file ID.
    return NextResponse.json(
      {
        success: true,
        provider: 'GOOGLE_DRIVE',
        fileId: savedFile.id,
        name: savedFile.name,
        size: savedFile.size.toString(),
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

    console.error('[Google Drive upload]', err)

    return jsonError(
      'Google Drive upload failed. Please check your connection and try again.',
      500
    )
  }
}
