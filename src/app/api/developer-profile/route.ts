
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { supabaseAdmin } from '@/lib/supabase-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0

const bucket =
  process.env.SUPABASE_STORAGE_BUCKET || 'familyvault-files'

async function getAvatarUrl(
  avatarPath: string | null
): Promise<string | null> {
  if (!avatarPath) return null

  // Existing absolute image URLs.
  if (
    avatarPath.startsWith('https://') ||
    avatarPath.startsWith('http://')
  ) {
    return avatarPath
  }

  // Support older locally stored avatars.
  if (avatarPath.startsWith('/uploads/avatars/')) {
    return avatarPath
  }

  // Generate a fresh URL for the private Supabase storage object.
  const { data, error } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUrl(avatarPath, 60 * 60)

  if (error) {
    console.error('[Public developer avatar]', error)
    return null
  }

  return data.signedUrl
}

export async function GET() {
  try {
    const developer = await prisma.user.findFirst({
      where: {
        role: 'SUPER_ADMIN',
      },
      select: {
        name: true,
        avatarUrl: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    })

    if (!developer) {
      return NextResponse.json(
        { developer: null },
        {
          status: 200,
          headers: {
            'Cache-Control': 'no-store, max-age=0',
          },
        }
      )
    }

    const avatarUrl = await getAvatarUrl(developer.avatarUrl)

    return NextResponse.json(
      {
        developer: {
          name: developer.name,
          avatarUrl,
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    )
  } catch (error) {
    console.error('[Public developer profile GET]', error)

    return NextResponse.json(
      { error: 'Unable to load developer profile' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    )
  }
}
