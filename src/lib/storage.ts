// FamilyVault — S3-compatible private storage helpers
// Configure via environment variables — see .env.example

import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

function getS3Client() {
  return new S3Client({
    region: process.env.S3_REGION ?? 'us-east-1',
    endpoint: process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
    },
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  })
}

const BUCKET = process.env.S3_BUCKET ?? 'familyvault'

export function generateStorageKey(userId: string, filename: string): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 8)
  const ext = filename.split('.').pop() ?? 'bin'
  return `users/${userId}/${timestamp}-${random}.${ext}`
}

export async function getUploadUrl(key: string, contentType: string, contentLength: number) {
  const client = getS3Client()
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
    ContentLength: contentLength,
    ServerSideEncryption: 'AES256',
  })
  return getSignedUrl(client, command, { expiresIn: 900 }) // 15 min
}

export async function getDownloadUrl(key: string, filename: string, expiresIn = 300) {
  const client = getS3Client()
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${encodeURIComponent(filename)}"`,
  })
  return getSignedUrl(client, command, { expiresIn })
}

export async function deleteObject(key: string) {
  const client = getS3Client()
  await client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }))
}

export async function objectExists(key: string): Promise<boolean> {
  try {
    const client = getS3Client()
    await client.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }))
    return true
  } catch {
    return false
  }
}
