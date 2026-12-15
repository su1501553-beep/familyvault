

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const CATEGORIES = [
  { label: 'Images', key: 'images', prefix: 'image/' },
  { label: 'Videos', key: 'videos', prefix: 'video/' },
  { label: 'Music', key: 'audio', prefix: 'audio/' },
  {
    label: 'Documents',
    key: 'documents',
    prefixes: [
      'application/pdf',
      'application/msword',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument',
      'application/vnd.oasis.opendocument',
      'text/',
    ],
  },
  {
    label: 'Archives',
    key: 'archives',
    prefixes: [
      'application/zip',
      'application/x-zip',
      'application/x-tar',
      'application/gzip',
      'application/x-7z',
      'application/x-rar',
      'application/vnd.rar',
    ],
  },
]

export async function GET() {
  try {
    const maintenance = await getMaintenanceApiResponse()
    if (maintenance) return maintenance

    const user = await requireAuth()

    const [account, groupedFiles] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          storageQuota: true,
        },
      }),

      prisma.file.groupBy({
        by: ['mimeType'],
        where: {
          userId: user.id,
          status: 'ACTIVE',
          uploadCompletedAt: { not: null },
        },

        _sum: {
          size: true,
        },
      }),
    ])

    if (!account) {
      return NextResponse.json(
        { error: 'User not found.' },
        { status: 404 },
      )
    }

    const totals: Record<string, bigint> = {
      images: BigInt(0),
      videos: BigInt(0),
      audio: BigInt(0),
      documents: BigInt(0),
      archives: BigInt(0),
      other: BigInt(0),
    }

    let used = BigInt(0)

    for (const group of groupedFiles) {
      const mime = group.mimeType.toLowerCase()
      const size = group._sum.size ?? BigInt(0)

      // Total storage usage from actual file records across all providers.
      used += size

      if (mime.startsWith('image/')) {
        totals.images += size
      } else if (mime.startsWith('video/')) {
        totals.videos += size
      } else if (mime.startsWith('audio/')) {
        totals.audio += size
      } else if (
        CATEGORIES.find(
          (category) =>
            category.key === 'documents' &&
            category.prefixes?.some((prefix) =>
              mime.startsWith(prefix),
            ),
        )
      ) {
        totals.documents += size
      } else if (
        CATEGORIES.find(
          (category) =>
            category.key === 'archives' &&
            category.prefixes?.some((prefix) =>
              mime.startsWith(prefix),
            ),
        )
      ) {
        totals.archives += size
      } else {
        totals.other += size
      }
    }

    const quota = account.storageQuota

    const available =
      quota > used ? quota - used : BigInt(0)

    const percentage =
      quota > BigInt(0)
        ? Math.min(
            100,
            Number((used * BigInt(10000)) / quota) / 100,
          )
        : 0

    return NextResponse.json(
      {
        storage: {
          used: used.toString(),
          quota: quota.toString(),
          available: available.toString(),
          percentage,
          breakdown: {
            images: totals.images.toString(),
            videos: totals.videos.toString(),
            documents: totals.documents.toString(),
            audio: totals.audio.toString(),
            archives: totals.archives.toString(),
            other: totals.other.toString(),
          },
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    )
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 },
      )
    }

    console.error('[storage GET]', err)

    return NextResponse.json(
      { error: 'Unable to load storage information.' },
      { status: 500 },
    )
  }
}
