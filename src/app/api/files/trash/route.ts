

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { StorageProvider } from '@prisma/client'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { deleteSupabaseObject } from '@/lib/supabase-storage'
import { deleteGoogleDriveFile } from '@/lib/google/drive'

export const runtime = 'nodejs'

const DELETION_LEASE_MS = 10 * 60 * 1000

function authError(err: unknown) {
  return err instanceof Error && err.message === 'UNAUTHORIZED'
}

function unauthorized() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401 }
  )
}

// GET: List files in Trash.
export async function GET(_req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const files = await prisma.file.findMany({
      where: {
        userId: user.id,
        status: 'TRASHED',
      },
      orderBy: {
        trashedAt: 'desc',
      },
    })

    return NextResponse.json({
      files: files.map((file) => ({
        ...file,
        size: file.size.toString(),
      })),
      total: files.length,
    })
  } catch (err) {
    if (authError(err)) return unauthorized()

    console.error('[trash GET]', err)

    return NextResponse.json(
      { error: 'Unable to load Trash.' },
      { status: 500 }
    )
  }
}

// DELETE: Permanently empty Trash.
export async function DELETE(_req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    // Include interrupted DELETING records so they can be
    // recovered once their lease expires.
    const files = await prisma.file.findMany({
      where: {
        userId: user.id,
        status: {
          in: ['TRASHED', 'DELETING'],
        },
      },
select: {
  id: true,
  storageKey: true,
  storageProvider: true,
  size: true,
  status: true,
  deletionStartedAt: true,
  uploadCompletedAt: true,
},
    })

    let deletedCount = 0
    let failedCount = 0
    let skippedCount = 0
    let deletedBytes = BigInt(0)

    for (const file of files) {
      let claimAt: Date | null = null

      try {
        // Claim a file that is still in Trash.
        if (file.status === 'TRASHED') {
          claimAt = new Date()

          const claimed = await prisma.file.updateMany({
where: {
  id: file.id,
  userId: user.id,
  status: 'TRASHED',
  uploadCompletedAt: { not: null },
},
            data: {
              status: 'DELETING',
              deletionStartedAt: claimAt,
            },
          })

          if (claimed.count !== 1) {
            skippedCount += 1
            continue
          }
        } else if (file.status === 'DELETING') {
          // Reclaim only interrupted deletions with an expired lease.
          const previousClaim = file.deletionStartedAt
          const cutoff = new Date(
            Date.now() - DELETION_LEASE_MS
          )

          const isStale =
            previousClaim === null ||
            previousClaim.getTime() <= cutoff.getTime()

          if (!isStale) {
            skippedCount += 1
            continue
          }

          claimAt = new Date()

          const reclaimed = await prisma.file.updateMany({
            where: {
              id: file.id,
              userId: user.id,
              status: 'DELETING',
              deletionStartedAt: previousClaim,
            },
            data: {
              deletionStartedAt: claimAt,
            },
          })

          if (reclaimed.count !== 1) {
            skippedCount += 1
            continue
          }
        } else {
          skippedCount += 1
          continue
        }

        if (!claimAt) {
          skippedCount += 1
          continue
        }

        // Delete from the original storage provider.
        if (
          file.storageProvider === StorageProvider.GOOGLE_DRIVE
        ) {
          await deleteGoogleDriveFile(
            user.id,
            file.storageKey
          )
        } else if (
          file.storageProvider === StorageProvider.SUPABASE
        ) {
          await deleteSupabaseObject(file.storageKey)
        } else {
          throw new Error('Unsupported storage provider')
        }

        // Finalize only if we still own this exact claim.
        // The quota is decremented only once, if the record
        // is successfully removed.
        const result = await prisma.$transaction(
          async (tx) => {
            const deletion = await tx.file.deleteMany({
              where: {
                id: file.id,
                userId: user.id,
                status: 'DELETING',
                deletionStartedAt: claimAt,
              },
            })

            if (deletion.count !== 1) {
              return false
            }

if (file.uploadCompletedAt) {
  await tx.user.update({
    where: {
      id: user.id,
    },
    data: {
      storageUsed: {
        decrement: file.size,
      },
    },
  })
}

            return true
          }
        )

        if (result) {
          deletedCount += 1
          deletedBytes += file.size
        } else {
          skippedCount += 1
        }
      } catch (err) {
        failedCount += 1

        console.error(
          `[trash DELETE] Failed to delete ${file.id}`,
          err
        )
      }
    }

    const success = failedCount === 0 && skippedCount === 0

    return NextResponse.json({
      success,
      deletedCount,
      failedCount,
      skippedCount,
      deletedBytes: deletedBytes.toString(),
      message: success
        ? 'Trash emptied successfully.'
        : `${deletedCount} files deleted; ${failedCount} failed; ${skippedCount} skipped because they were already being processed.`,
    })
  } catch (err) {
    if (authError(err)) return unauthorized()

    console.error('[trash DELETE]', err)

    return NextResponse.json(
      { error: 'Unable to empty Trash.' },
      { status: 500 }
    )
  }
}
