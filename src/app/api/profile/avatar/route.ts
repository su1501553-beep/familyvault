
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { prisma } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase-admin'

export const runtime = 'nodejs'

const MAX_FILE_SIZE = 5 * 1024 * 1024

const bucket =
  process.env.SUPABASE_STORAGE_BUCKET || 'familyvault-files'

const allowedTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { success: false, error: message },
    { status }
  )
}

function isValidImage(bytes: Buffer, extension: string) {
  const isJpeg =
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff

  const isPng = bytes
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))

  const isWebp =
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'

  return (
    (extension === 'jpg' && isJpeg) ||
    (extension === 'png' && isPng) ||
    (extension === 'webp' && isWebp)
  )
}

async function createAvatarUrl(path: string) {
  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUrl(path, 60 * 60)

  if (error || !data?.signedUrl) {
    console.error('[Avatar signed URL]', error)
    throw new Error('Unable to generate profile photo URL.')
  }

  return data.signedUrl
}

async function removePreviousAvatar(path: string | null) {
  // Only remove avatars created by this feature.
  if (!path || !path.startsWith('avatars/')) return

  const { error } = await supabaseAdmin.storage
    .from(bucket)
    .remove([path])

  if (error) {
    console.error('[Previous avatar cleanup]', error)
  }
}

function isUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  )
}

export async function POST(req: NextRequest) {
  let uploadedPath: string | null = null

  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const formData = await req.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return jsonError('Please select a profile image.', 400)
    }

    const extension = allowedTypes[file.type]

    if (!extension) {
      return jsonError(
        'Only JPEG, PNG and WebP images are allowed.',
        400
      )
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return jsonError(
        'Image must be smaller than 5 MB.',
        400
      )
    }

    const bytes = Buffer.from(await file.arrayBuffer())

    if (!isValidImage(bytes, extension)) {
      return jsonError(
        'The selected file is not a valid image.',
        400
      )
    }

    const avatarPath =
      `avatars/${user.id}/${randomUUID()}.${extension}`

    uploadedPath = avatarPath

    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(avatarPath, bytes, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      console.error('[Avatar upload]', uploadError)
      return jsonError(
        'Unable to upload your profile photo.',
        500
      )
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { avatarUrl: true },
    })

    if (!currentUser) {
      await supabaseAdmin.storage
        .from(bucket)
        .remove([avatarPath])

      uploadedPath = null

      return jsonError('User not found.', 404)
    }

    const avatarUrl = await createAvatarUrl(avatarPath)

    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl: avatarPath },
    })

    uploadedPath = null

    // Clean up the old image after the new image is saved.
    await removePreviousAvatar(currentUser.avatarUrl)

    return NextResponse.json({
      success: true,
      avatarUrl,
      message: 'Profile photo updated successfully.',
    })
  } catch (error) {
    if (uploadedPath) {
      await supabaseAdmin.storage
        .from(bucket)
        .remove([uploadedPath])
        .catch(cleanupError => {
          console.error('[Avatar upload cleanup]', cleanupError)
        })
    }

    if (isUnauthorized(error)) {
      return jsonError('Please sign in first.', 401)
    }

    console.error('[Profile avatar POST]', error)

    return jsonError(
      'Unable to update your profile photo.',
      500
    )
  }
}

export async function DELETE() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { avatarUrl: true },
    })

    if (!currentUser) {
      return jsonError('User not found.', 404)
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl: null },
    })

    await removePreviousAvatar(currentUser.avatarUrl)

    return NextResponse.json({
      success: true,
      avatarUrl: null,
      message: 'Profile photo removed successfully.',
    })
  } catch (error) {
    if (isUnauthorized(error)) {
      return jsonError('Please sign in first.', 401)
    }

    console.error('[Profile avatar DELETE]', error)

    return jsonError(
      'Unable to remove profile photo.',
      500
    )
  }
}
