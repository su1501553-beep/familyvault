
import { NextResponse } from 'next/server'
import { Readable } from 'node:stream'

import { prisma } from '@/lib/db'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { downloadGoogleDriveFile } from '@/lib/google/drive'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_FOLDER_DEPTH = 100
const MAX_SHARED_FOLDERS = 5000
const SIGNED_URL_TTL = 300

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: { 'Cache-Control': 'no-store' },
    }
  )
}

function notFound() {
  return jsonError(
    'This shared file is unavailable.',
    404
  )
}

function safeFilename(value: string) {
  return (value || 'download')
    .replace(/[\r\n\0]/g, '_')
    .slice(0, 255)
}

async function getSharedFolderIds(
  rootFolderId: string,
  ownerId: string
): Promise<Set<string> | null> {
  const rootFolder = await prisma.folder.findFirst({
    where: {
      id: rootFolderId,
      userId: ownerId,
    },
    select: {
      id: true,
    },
  })

  if (!rootFolder) {
    return null
  }

  const folderIds = new Set([rootFolder.id])
  let frontier = [rootFolder.id]
  let depth = 0

  while (frontier.length > 0) {
    if (depth >= MAX_FOLDER_DEPTH) {
      throw new Error('SHARED_FOLDER_DEPTH_EXCEEDED')
    }

    const children = await prisma.folder.findMany({
      where: {
        parentId: { in: frontier },
        userId: ownerId,
      },
      select: {
        id: true,
      },
    })

    const nextFrontier: string[] = []

    for (const child of children) {
      if (folderIds.has(child.id)) {
        continue
      }

      folderIds.add(child.id)
      nextFrontier.push(child.id)

      if (folderIds.size > MAX_SHARED_FOLDERS) {
        throw new Error('SHARED_FOLDER_LIMIT_EXCEEDED')
      }
    }

    frontier = nextFrontier
    depth++
  }

  return folderIds
}

export async function GET(
  _req: Request,
  {
    params,
  }: {
    params: Promise<{
      token: string
      fileId: string
    }>
  }
) {
  try {
    const { token, fileId } = await params

    if (
      !/^[a-f0-9]{64}$/.test(token) ||
      !fileId
    ) {
      return notFound()
    }

    // Always resolve the share again.
    // A deleted/revoked share must not authorize new downloads.
    const share = await prisma.share.findUnique({
      where: { token },
      select: {
        createdBy: true,
        permission: true,
        expiresAt: true,
        fileId: true,
        folderId: true,
      },
    })

    if (
      !share ||
      share.permission !== 'VIEW' ||
      (share.expiresAt && share.expiresAt <= new Date()) ||
      Boolean(share.fileId) === Boolean(share.folderId)
    ) {
      return notFound()
    }

    // The requested file must belong to the original share creator.
    const file = await prisma.file.findFirst({
      where: {
        id: fileId,
        userId: share.createdBy,
        status: 'ACTIVE',
        uploadCompletedAt: { not: null },
      },
    })

    if (!file) {
      return notFound()
    }

    // Verify that the requested file is inside the exact shared resource.
    if (share.fileId) {
      if (file.id !== share.fileId) {
        return notFound()
      }
    } else if (share.folderId) {
      const folderIds = await getSharedFolderIds(
        share.folderId,
        share.createdBy
      )

      if (!folderIds) {
        return notFound()
      }

      if (
        !file.folderId ||
        !folderIds.has(file.folderId)
      ) {
        return notFound()
      }
    }

    // Google Drive: stream through the original owner's connection.
    if (file.storageProvider === 'GOOGLE_DRIVE') {
      const driveStream = await downloadGoogleDriveFile(
        file.userId,
        file.storageKey
      )

      const responseStream = Readable.toWeb(
        driveStream
      ) as ReadableStream<Uint8Array>

      const filename = safeFilename(file.originalName)

      const fallbackFilename = filename
        .replace(/[^\x20-\x7E]/g, '_')
        .replace(/["\\]/g, '_')

      const headers = new Headers({
        'Content-Type':
          file.mimeType || 'application/octet-stream',

        'Content-Disposition':
          `attachment; filename="${fallbackFilename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,

        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      })

      if (file.size > BigInt(0)) {
        headers.set(
          'Content-Length',
          file.size.toString()
        )
      }

      return new NextResponse(responseStream, {
        status: 200,
        headers,
      })
    }

    // Supabase: issue a short-lived download URL only after authorization.
    if (file.storageProvider === 'SUPABASE') {
      const bucket = process.env.SUPABASE_STORAGE_BUCKET

      if (!bucket) {
        console.error(
          '[Public share download] Storage bucket is not configured.'
        )

        return jsonError(
          'File download is temporarily unavailable.',
          500
        )
      }

      const { data, error } = await supabaseAdmin.storage
        .from(bucket)
        .createSignedUrl(
          file.storageKey,
          SIGNED_URL_TTL,
          {
            download: file.originalName,
          }
        )

      if (error || !data?.signedUrl) {
        console.error(
          '[Public share download] Supabase error:',
          error
        )

        return notFound()
      }

      return NextResponse.redirect(data.signedUrl, {
        headers: {
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }

    return notFound()
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'SHARED_FOLDER_DEPTH_EXCEEDED'
    ) {
      return jsonError(
        'The shared folder exceeds the supported nesting depth.',
        413
      )
    }

    if (
      error instanceof Error &&
      error.message === 'SHARED_FOLDER_LIMIT_EXCEEDED'
    ) {
      return jsonError(
        'The shared folder contains too many subfolders.',
        413
      )
    }

    console.error('[Public share download]', error)

    return jsonError(
      'Unable to download this shared file.',
      500
    )
  }
}
