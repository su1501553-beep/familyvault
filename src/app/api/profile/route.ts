
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { supabaseAdmin } from '@/lib/supabase-admin'

export const runtime = 'nodejs'

const updateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  username: z.string().trim().min(3).max(50).nullable().optional(),
})

const bucket =
  process.env.SUPABASE_STORAGE_BUCKET || 'familyvault-files'

type ProfileData = {
  id: string
  name: string
  email: string
  username: string | null
  avatarUrl: string | null
  role: string
  emailVerified: Date | null
  storageQuota: bigint
  storageUsed: bigint
  createdAt: Date
  lastLoginAt: Date | null
}

function isUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  )
}

/**
 * Resolves a FamilyVault uploaded avatar.
 *
 * Supports:
 * - Existing HTTP/HTTPS image URLs
 * - Older locally stored avatar paths
 * - Supabase Storage paths
 */
async function getUploadedAvatarUrl(
  avatarPath: string | null
): Promise<string | null> {
  if (!avatarPath) return null

  if (
    avatarPath.startsWith('https://') ||
    avatarPath.startsWith('http://')
  ) {
    return avatarPath
  }

  if (avatarPath.startsWith('/uploads/avatars/')) {
    return avatarPath
  }

  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUrl(avatarPath, 60 * 60)

  if (error || !data?.signedUrl) {
    console.error('[Profile avatar URL]', error)
    return null
  }

  return data.signedUrl
}

/**
 * Retrieves the user's Google profile picture
 * from their saved Google Drive connection.
 */
async function getGooglePictureUrl(
  userId: string
): Promise<string | null> {
  try {
    const connection =
      await prisma.googleDriveConnection.findUnique({
        where: {
          userId,
        },
        select: {
          googlePictureUrl: true,
        },
      })

    const picture = connection?.googlePictureUrl

    if (
      !picture ||
      !picture.startsWith('https://')
    ) {
      return null
    }

    return picture
  } catch (error) {
    console.error('[Google profile picture]', error)
    return null
  }
}

/**
 * Avatar priority:
 * 1. FamilyVault uploaded avatar
 * 2. Connected Google account picture
 * 3. null (frontend displays default avatar)
 */
async function getProfileAvatarUrl(
  userId: string,
  avatarPath: string | null
): Promise<string | null> {
  const uploadedAvatar =
    await getUploadedAvatarUrl(avatarPath)

  if (uploadedAvatar) {
    return uploadedAvatar
  }

  return getGooglePictureUrl(userId)
}

/**
 * Converts BigInt values into strings
 * and emailVerified into an ISO date string
 * so they can safely be returned as JSON.
 */
function serializeProfile(
  profile: ProfileData,
  avatarUrl: string | null
) {
  return {
    ...profile,
    avatarUrl,
    emailVerified: profile.emailVerified?.toISOString() ?? null,
    storageQuota: profile.storageQuota.toString(),
    storageUsed: profile.storageUsed.toString(),
  }
}

/**
 * GET /api/profile
 *
 * Loads the authenticated user's profile.
 */
export async function GET() {
  try {

   const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const profile = await prisma.user.findUnique({
      where: {
        id: user.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
        storageQuota: true,
        storageUsed: true,
        createdAt: true,
        lastLoginAt: true,
      },
    })

    if (!profile) {
      return NextResponse.json(
        {
          success: false,
          error: 'User not found.',
        },
        {
          status: 404,
        }
      )
    }

    const avatarUrl = await getProfileAvatarUrl(
      user.id,
      profile.avatarUrl
    )
    const googleSignInLinked = Boolean(await prisma.account.findFirst({
      where: { userId: user.id, provider: 'google' },
      select: { id: true },
    }))

    return NextResponse.json({
      success: true,
      user: { ...serializeProfile(profile, avatarUrl), googleSignInLinked },
    })
  } catch (error) {
    if (isUnauthorized(error)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required.',
        },
        {
          status: 401,
        }
      )
    }

    console.error('[Profile GET]', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Unable to load your profile.',
      },
      {
        status: 500,
      }
    )
  }
}

/**
 * PATCH /api/profile
 *
 * Updates the authenticated user's profile.
 */
export async function PATCH(req: NextRequest) {
  try {
   const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid JSON request body.',
        },
        {
          status: 400,
        }
      )
    }

    const parsed = updateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid profile information.',
          details: parsed.error.flatten(),
        },
        {
          status: 400,
        }
      )
    }

    const data = parsed.data

    // Check whether the username is already taken.
    if (data.username) {
      const existing = await prisma.user.findFirst({
        where: {
          username: data.username,
          NOT: {
            id: user.id,
          },
        },
        select: {
          id: true,
        },
      })

      if (existing) {
        return NextResponse.json(
          {
            success: false,
            error: 'Username already taken.',
          },
          {
            status: 409,
          }
        )
      }
    }

    // Update profile information.
    const updated = await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        ...(data.name !== undefined && {
          name: data.name,
        }),

        ...(data.username !== undefined && {
          username: data.username || null,
        }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
        storageQuota: true,
        storageUsed: true,
        createdAt: true,
        lastLoginAt: true,
      },
    })

    const avatarUrl = await getProfileAvatarUrl(
      user.id,
      updated.avatarUrl
    )

    return NextResponse.json({
      success: true,
      user: serializeProfile(updated, avatarUrl),
      message: 'Profile updated successfully.',
    })
  } catch (error) {
    if (isUnauthorized(error)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Authentication required.',
        },
        {
          status: 401,
        }
      )
    }

    console.error('[Profile PATCH]', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Unable to update your profile.',
      },
      {
        status: 500,
      }
    )
  }
}
