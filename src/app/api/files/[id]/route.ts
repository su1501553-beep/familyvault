

import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { deleteGoogleDriveFile } from '@/lib/google/drive'

const BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET || 'familyvault-files'

// A deletion claim can be reclaimed if its previous worker
// has been interrupted for longer than this period.
const DELETION_LEASE_MS = 10 * 60 * 1000

type RouteContext = {
  params: Promise<{ id: string }>
}

function authError(err: unknown) {
  return err instanceof Error && err.message === 'UNAUTHORIZED'
}

function unauthorized() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401 }
  )
}

// GET: Retrieve a file belonging to the current user.
export async function GET(
  _req: NextRequest,
  { params }: RouteContext
) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const { id } = await params

const file = await prisma.file.findFirst({
  where: {
    id,
    userId: user.id,
    status: 'ACTIVE',
    uploadCompletedAt: { not: null },
  },
})

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      file: {
        ...file,
        size: file.size.toString(),
      },
    })
  } catch (err) {
    if (authError(err)) return unauthorized()

    console.error('[file GET]', err)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PATCH: Restore, rename, or move a file.
export async function PATCH(
  req: NextRequest,
  { params }: RouteContext
) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const { id } = await params

const file = await prisma.file.findFirst({
  where: {
    id,
    userId: user.id,
    uploadCompletedAt: { not: null },
  },
})

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    const body = await req.json()

    // Restore only if the file is still TRASHED.
    if (body.action === 'restore') {
      const restored = await prisma.file.updateMany({
        where: {
          id,
          userId: user.id,
          status: 'TRASHED',
        },
        data: {
          status: 'ACTIVE',
          trashedAt: null,
          deletionStartedAt: null,
        },
      })

      if (restored.count !== 1) {
        return NextResponse.json(
          {
            error:
              'This file cannot be restored because its state has changed or deletion is in progress.',
          },
          { status: 409 }
        )
      }

      const updated = await prisma.file.findFirst({
        where: { id, userId: user.id },
      })

      if (!updated) {
        return NextResponse.json(
          { error: 'File not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        file: {
          ...updated,
          size: updated.size.toString(),
        },
      })
    }

    // Rename and move are allowed only while ACTIVE.
    const updateData: {
      name?: string
      folderId?: string | null
    } = {}

    if (
      typeof body.name === 'string' &&
      body.name.trim()
    ) {
      updateData.name = body.name.trim()
    }

    if (body.folderId !== undefined) {
      const folderId = body.folderId ?? null

      if (folderId !== null) {
        const folder = await prisma.folder.findFirst({
          where: {
            id: folderId,
            userId: user.id,
          },
        })

        if (!folder) {
          return NextResponse.json(
            { error: 'Destination folder not found.' },
            { status: 404 }
          )
        }
      }

      updateData.folderId = folderId
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid changes provided.' },
        { status: 400 }
      )
    }

const updatedCount = await prisma.file.updateMany({
  where: {
    id,
    userId: user.id,
    status: 'ACTIVE',
    uploadCompletedAt: { not: null },
  },
  data: updateData,
})

    if (updatedCount.count !== 1) {
      return NextResponse.json(
        { error: 'Only active files can be updated.' },
        { status: 409 }
      )
    }

    const updated = await prisma.file.findFirst({
      where: { id, userId: user.id },
    })

    if (!updated) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      file: {
        ...updated,
        size: updated.size.toString(),
      },
    })
  } catch (err) {
    if (authError(err)) return unauthorized()

    console.error('[file PATCH]', err)

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE:
// 1. ACTIVE -> TRASHED
// 2. TRASHED -> DELETING (claim)
// 3. Delete from storage
// 4. Delete database record and decrement quota once.
export async function DELETE(
  _req: NextRequest,
  { params }: RouteContext
) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const { id } = await params

    let file = await prisma.file.findFirst({
      where: {
        id,
        userId: user.id,
      },
    })

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      )
    }

    // First DELETE request: move ACTIVE to TRASHED.
    if (file.status === 'ACTIVE') {
      const trashed = await prisma.file.updateMany({
        where: {
          id,
          userId: user.id,
          status: 'ACTIVE',
        },
        data: {
          status: 'TRASHED',
          trashedAt: new Date(),
          deletionStartedAt: null,
        },
      })

      if (trashed.count === 1) {
        return NextResponse.json({
          success: true,
          trashed: true,
        })
      }

      // State changed concurrently; fetch the latest state.
      file = await prisma.file.findFirst({
        where: { id, userId: user.id },
      })

      if (!file) {
        return NextResponse.json(
          { error: 'File not found' },
          { status: 404 }
        )
      }
    }

    // Only TRASHED files may begin permanent deletion.
    if (file.status === 'TRASHED') {
      const claimAt = new Date()

      const claimed = await prisma.file.updateMany({
        where: {
          id,
          userId: user.id,
          status: 'TRASHED',
        },
        data: {
          status: 'DELETING',
          deletionStartedAt: claimAt,
        },
      })

      if (claimed.count !== 1) {
        return NextResponse.json(
          {
            error: 'File deletion is already being processed.',
          },
          { status: 409 }
        )
      }

      // Refresh the file snapshot after claiming.
      file = await prisma.file.findFirst({
        where: {
          id,
          userId: user.id,
          status: 'DELETING',
          deletionStartedAt: claimAt,
        },
      })

      if (!file) {
        return NextResponse.json(
          { error: 'Deletion claim could not be verified.' },
          { status: 409 }
        )
      }
    } else if (file.status === 'DELETING') {
      // Retry an interrupted deletion only after the lease expires.
      const previousClaim = file.deletionStartedAt
      const cutoff = new Date(
        Date.now() - DELETION_LEASE_MS
      )

      const isStale =
        previousClaim === null ||
        previousClaim.getTime() <= cutoff.getTime()

      if (!isStale) {
        return NextResponse.json(
          {
            error: 'File deletion is already being processed.',
          },
          { status: 409 }
        )
      }

      const claimAt = new Date()

      // Compare-and-swap: reclaim only the exact stale claim
      // we just inspected.
      const reclaimed = await prisma.file.updateMany({
        where: {
          id,
          userId: user.id,
          status: 'DELETING',
          deletionStartedAt: previousClaim,
        },
        data: {
          deletionStartedAt: claimAt,
        },
      })

      if (reclaimed.count !== 1) {
        return NextResponse.json(
          {
            error: 'Another request has claimed this deletion.',
          },
          { status: 409 }
        )
      }

      file = {
        ...file,
        deletionStartedAt: claimAt,
      }
    } else {
      return NextResponse.json(
        { error: 'File cannot be permanently deleted in its current state.' },
        { status: 409 }
      )
    }

    // Capture the claim timestamp. Finalization must still
    // match this exact claim.
    const claimAt = file.deletionStartedAt

    if (!claimAt) {
      return NextResponse.json(
        { error: 'Deletion claim is missing.' },
        { status: 409 }
      )
    }

    // Delete the physical object from its original provider.
    if (file.storageProvider === 'GOOGLE_DRIVE') {
      await deleteGoogleDriveFile(
        user.id,
        file.storageKey
      )
    } else {
      const { error } = await supabaseAdmin.storage
        .from(BUCKET)
        .remove([file.storageKey])

      if (error) {
        console.error(
          '[Supabase permanent deletion]',
          error
        )

        throw new Error(
          'Unable to delete file from Supabase storage.'
        )
      }
    }

    // Finalize only if this request still owns the claim.
    // Quota is decremented only if the record was deleted.
    const deleted = await prisma.$transaction(
      async (tx) => {
        const result = await tx.file.deleteMany({
          where: {
            id,
            userId: user.id,
            status: 'DELETING',
            deletionStartedAt: claimAt,
          },
        })

if (result.count === 1 && file.uploadCompletedAt) {
  await tx.user.update({
    where: { id: user.id },
    data: {
      storageUsed: {
        decrement: file.size,
      },
    },
  })
}

        return result.count
      }
    )

    if (deleted !== 1) {
      return NextResponse.json(
        {
          error:
            'The storage object was deleted, but this request no longer owns the deletion record. Retry if the file remains.',
        },
        { status: 409 }
      )
    }

    return NextResponse.json({
      success: true,
      deleted: true,
    })
  } catch (err) {
    if (authError(err)) return unauthorized()

    console.error('[file DELETE]', err)

    return NextResponse.json(
      {
        error: 'Unable to delete file. Please try again.',
      },
      { status: 500 }
    )
  }
}
