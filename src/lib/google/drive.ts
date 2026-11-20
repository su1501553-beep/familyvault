
import { google } from 'googleapis'
import type { drive_v3 } from 'googleapis'
import { Readable } from 'node:stream'

import { prisma } from '@/lib/db'
import { decryptGoogleToken } from './encryption'
import {
  getGoogleOAuthClient,
  GOOGLE_DRIVE_SCOPE,
} from './oauth'

/**
 * Creates an authenticated Google Drive client
 * using the user's saved encrypted refresh token.
 */
export async function getGoogleDriveClient(
  userId: string
): Promise<drive_v3.Drive> {
  if (!userId) {
    throw new Error('User ID is required')
  }

  const connection =
    await prisma.googleDriveConnection.findUnique({
      where: {
        userId,
      },
      select: {
        encryptedRefreshToken: true,
        scopes: true,
      },
    })

  if (!connection) {
    throw new Error('Google Drive is not connected')
  }

  if (!connection.scopes.includes(GOOGLE_DRIVE_SCOPE)) {
    throw new Error(
      'Google Drive file access permission is missing. Please reconnect your Google account.'
    )
  }

  let refreshToken: string

  try {
    refreshToken = decryptGoogleToken(
      connection.encryptedRefreshToken
    )
  } catch (error) {
    console.error('[Google Drive token decryption]', error)

    throw new Error(
      'Unable to access your Google Drive connection. Please reconnect your account.'
    )
  }

  const oauthClient = getGoogleOAuthClient()

  oauthClient.setCredentials({
    refresh_token: refreshToken,
  })

  return google.drive({
    version: 'v3',
    auth: oauthClient,
  })
}

export type GoogleDriveUploadOptions = {
  name: string
  mimeType: string
  content: Buffer | Readable
  parentFolderId?: string
}

export type GoogleDriveFile = {
  id?: string | null
  name?: string | null
  mimeType?: string | null
  size?: string | null
  webViewLink?: string | null
  createdTime?: string | null
  modifiedTime?: string | null
}

/**
 * Uploads a file to the connected user's Google Drive.
 */
export async function uploadGoogleDriveFile(
  userId: string,
  options: GoogleDriveUploadOptions
): Promise<GoogleDriveFile> {
  if (!options.name.trim()) {
    throw new Error('File name is required')
  }

  if (!options.mimeType.trim()) {
    throw new Error('File MIME type is required')
  }

  const drive = await getGoogleDriveClient(userId)

  const body = Buffer.isBuffer(options.content)
    ? Readable.from(options.content)
    : options.content

  const response = await drive.files.create({
    requestBody: {
      name: options.name,
      ...(options.parentFolderId && {
        parents: [options.parentFolderId],
      }),
    },
    media: {
      mimeType: options.mimeType,
      body,
    },
    fields:
      'id,name,mimeType,size,webViewLink,createdTime,modifiedTime',
    supportsAllDrives: true,
  })

  if (!response.data.id) {
    throw new Error(
      'Google Drive did not return an uploaded file ID'
    )
  }

  return response.data
}

/**
 * Lists files accessible to the connected application.
 */
export async function listGoogleDriveFiles(
  userId: string,
  options?: {
    pageSize?: number
    pageToken?: string
    folderId?: string
  }
) {
  const drive = await getGoogleDriveClient(userId)

  const pageSize = Math.min(
    Math.max(options?.pageSize ?? 50, 1),
    1000
  )

  const queryParts = ['trashed = false']

  if (options?.folderId) {
    const escapedFolderId = options.folderId.replace(
      /\\/g,
      '\\\\'
    ).replace(/'/g, "\\'")

    queryParts.push(
      `'${escapedFolderId}' in parents`
    )
  }

  const response = await drive.files.list({
    pageSize,
    pageToken: options?.pageToken,
    q: queryParts.join(' and '),
    orderBy: 'modifiedTime desc',
    spaces: 'drive',
    fields:
      'nextPageToken,files(id,name,mimeType,size,webViewLink,createdTime,modifiedTime)',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  })

  return {
    files: response.data.files ?? [],
    nextPageToken: response.data.nextPageToken ?? null,
  }
}

/**
 * Downloads a file as a readable stream.
 */
export async function downloadGoogleDriveFile(
  userId: string,
  fileId: string
): Promise<Readable> {
  if (!fileId) {
    throw new Error('Google Drive file ID is required')
  }

  const drive = await getGoogleDriveClient(userId)

  const response = await drive.files.get(
    {
      fileId,
      alt: 'media',
      supportsAllDrives: true,
    },
    {
      responseType: 'stream',
    }
  )

  return response.data as Readable
}

/**
 * Retrieves Google Drive file metadata.
 */
export async function getGoogleDriveFileMetadata(
  userId: string,
  fileId: string
): Promise<GoogleDriveFile> {
  if (!fileId) {
    throw new Error('Google Drive file ID is required')
  }

  const drive = await getGoogleDriveClient(userId)

  const response = await drive.files.get({
    fileId,
    fields:
      'id,name,mimeType,size,webViewLink,createdTime,modifiedTime',
    supportsAllDrives: true,
  })

  return response.data
}

/**
 * Deletes a file from the connected user's Google Drive.
 */
export async function deleteGoogleDriveFile(
  userId: string,
  fileId: string
): Promise<void> {
  if (!fileId) {
    throw new Error('Google Drive file ID is required')
  }

  const drive = await getGoogleDriveClient(userId)

  try {
    await drive.files.delete({
      fileId,
      supportsAllDrives: true,
    })
  } catch (error: any) {
    const status = error?.code ?? error?.response?.status

    // Google Drive reports 404 when the file no longer exists
    // or is no longer accessible to this connection.
    if (status === 404) {
      return
    }

    throw error
  }
}