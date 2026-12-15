import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

const createShareSchema = z
  .object({
    type: z.enum(['FAMILY', 'LINK', 'USER']),
    fileId: z.string().min(1).optional(),
    folderId: z.string().min(1).optional(),
    familyId: z.string().min(1).optional(),
    recipientEmail: z.string().email().optional(),
    permission: z
      .enum(['VIEW', 'CONTRIBUTE', 'MANAGE'])
      .default('VIEW'),
    expiresAt: z.string().datetime().optional().nullable(),
  })
  .refine(
    (data) => Boolean(data.fileId) !== Boolean(data.folderId),
    {
      message: 'Provide exactly one fileId or folderId',
    }
  )
  .refine(
    (data) =>
      data.type !== 'FAMILY' || Boolean(data.familyId),
    {
      message: 'A family is required for family sharing',
    }
  )
  .refine(
    (data) =>
      data.type === 'FAMILY' || !data.familyId,
    {
      message: 'Only family shares can have a familyId',
    }
  )
  .refine(
    (data) =>
      data.type !== 'USER' || Boolean(data.recipientEmail),
    {
      message: 'A recipient email is required for direct sharing',
    }
  )
  .refine(
    (data) =>
      data.type === 'USER' || !data.recipientEmail,
    {
      message: 'Recipient email is only used for direct sharing',
    }
  )
  .refine(
    (data) =>
      data.type !== 'LINK' || data.permission === 'VIEW',
    {
      message: 'Public links currently support VIEW permission only',
    }
  )
  .refine(
    (data) =>
      data.type !== 'USER' || data.permission !== 'MANAGE',
    {
      message: 'Direct user sharing supports VIEW or CONTRIBUTE only',
    }
  )

function handleError(error: unknown) {
  if (
    error instanceof Error &&
    error.message === 'UNAUTHORIZED'
  ) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )
  }

  console.error('Shares API error:', error)

  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  )
}

/**
 * Checks the target folder and its ancestors.
 * A folder associated with another family cannot be shared
 * into the selected family.
 */
async function hasConflictingFamily(
  folderId: string,
  familyId: string
): Promise<boolean> {
  const visited = new Set<string>()

  let currentId: string | null = folderId
  let depth = 0

  while (currentId && depth < 100) {
    if (visited.has(currentId)) return true

    visited.add(currentId)

const folder: {
  id: string
  parentId: string | null
  familyId: string | null
} | null = await prisma.folder.findUnique({
  where: { id: currentId },
  select: {
    id: true,
    parentId: true,
    familyId: true,
  },
})

    if (!folder) return true

    if (
      folder.familyId &&
      folder.familyId !== familyId
    ) {
      return true
    }

    currentId = folder.parentId
    depth += 1
  }

  return currentId !== null
}

/**
 * GET: List shares created by the logged-in user.
 */
export async function GET() {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const shares = await prisma.share.findMany({
      where: {
        createdBy: user.id,
      },
      include: {
        file: {
          select: {
            id: true,
            name: true,
            originalName: true,
            mimeType: true,
            size: true,
            status: true,
          },
        },
        folder: {
          select: {
            id: true,
            name: true,
          },
        },
        family: {
          select: {
            id: true,
            name: true,
          },
        },
        recipient: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    const result = shares.map((share) => ({
      id: share.id,
      permission: share.permission,
      createdAt: share.createdAt,
      expiresAt: share.expiresAt,
      type: share.token
        ? 'LINK'
        : share.recipientId
          ? 'USER'
          : 'FAMILY',
      token: share.token,
      recipient: share.recipient,
      family: share.family,
      file: share.file
        ? {
            ...share.file,
            size: share.file.size.toString(),
          }
        : null,
      folder: share.folder,
    }))

    return NextResponse.json({ shares: result })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST: Create a family share, direct user share,
 * or secure public link.
 */
export async function POST(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    let body: unknown

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      )
    }

    const parsed = createShareSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Invalid sharing details',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      )
    }

    const {
      type,
      fileId,
      folderId,
      familyId,
      recipientEmail,
      permission,
      expiresAt,
    } = parsed.data

    const expiration = expiresAt
      ? new Date(expiresAt)
      : null

    if (
      expiration &&
      expiration.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: 'Expiration date must be in the future' },
        { status: 400 }
      )
    }

    // Resolve and validate the direct-share recipient.
    let recipientId: string | null = null
    let recipientName: string | null = null

    if (type === 'USER' && recipientEmail) {
      const normalizedEmail = recipientEmail.trim().toLowerCase()

      const recipient = await prisma.user.findFirst({
        where: {
          email: {
            equals: normalizedEmail,
            mode: 'insensitive',
          },
          isActive: true,
        },
        select: {
          id: true,
          name: true,
        },
      })

      if (!recipient) {
        return NextResponse.json(
          {
            error: 'No active FamilyVault account was found with that email address',
          },
          { status: 404 }
        )
      }

      if (recipient.id === user.id) {
        return NextResponse.json(
          { error: 'You cannot share a resource with yourself' },
          { status: 400 }
        )
      }

      recipientId = recipient.id
      recipientName = recipient.name
    }

    // Only the actual active Family Owner can create family shares.
    if (type === 'FAMILY' && familyId) {
      const family = await prisma.family.findUnique({
        where: { id: familyId },
        select: {
          id: true,
          ownerId: true,
          owner: {
            select: {
              isActive: true,
            },
          },
        },
      })

      if (!family) {
        return NextResponse.json(
          { error: 'Family not found' },
          { status: 404 }
        )
      }

      if (
        family.ownerId !== user.id ||
        !family.owner.isActive
      ) {
        return NextResponse.json(
          {
            error: 'Only the active Family Owner can manage family sharing',
          },
          { status: 403 }
        )
      }
    }

    // Validate file ownership and status.
    if (fileId) {
      const file = await prisma.file.findFirst({
where: {
  id: fileId,
  userId: user.id,
  status: 'ACTIVE',
  uploadCompletedAt: { not: null },
},
        select: {
          id: true,
          folderId: true,
          familyId: true,
        },
      })

      if (!file) {
        return NextResponse.json(
          { error: 'File not found or you do not own it' },
          { status: 404 }
        )
      }

      if (
        type === 'FAMILY' &&
        familyId &&
        file.familyId &&
        file.familyId !== familyId
      ) {
        return NextResponse.json(
          {
            error: 'This file is already associated with another family',
          },
          { status: 409 }
        )
      }

      if (
        type === 'FAMILY' &&
        familyId &&
        file.folderId
      ) {
        const conflict = await hasConflictingFamily(
          file.folderId,
          familyId
        )

        if (conflict) {
          return NextResponse.json(
            {
              error: 'The file belongs to a folder associated with another family or an invalid folder hierarchy',
            },
            { status: 409 }
          )
        }
      }
    }

    // Validate folder ownership.
    if (folderId) {
      const folder = await prisma.folder.findFirst({
        where: {
          id: folderId,
          userId: user.id,
        },
        select: {
          id: true,
          familyId: true,
        },
      })

      if (!folder) {
        return NextResponse.json(
          { error: 'Folder not found or you do not own it' },
          { status: 404 }
        )
      }

      if (
        type === 'FAMILY' &&
        familyId
      ) {
        if (
          folder.familyId &&
          folder.familyId !== familyId
        ) {
          return NextResponse.json(
            {
              error: 'This folder is already associated with another family',
            },
            { status: 409 }
          )
        }

        const conflict = await hasConflictingFamily(
          folderId,
          familyId
        )

        if (conflict) {
          return NextResponse.json(
            {
              error: 'The folder belongs to an invalid or conflicting family hierarchy',
            },
            { status: 409 }
          )
        }
      }
    }

    // Generate a cryptographically secure token for public links.
    const token =
      type === 'LINK'
        ? randomBytes(32).toString('hex')
        : null

    const resourceName = fileId
      ? (
          await prisma.file.findUnique({
            where: { id: fileId },
            select: { originalName: true },
          })
        )?.originalName ?? 'A file'
      : (
          await prisma.folder.findUnique({
            where: { id: folderId! },
            select: { name: true },
          })
        )?.name ?? 'A folder'

    // Create the share and its notifications in one transaction.
    const share = await prisma.$transaction(async (tx) => {
      if (type === 'FAMILY' && familyId) {
        if (folderId) {
          await tx.folder.update({
            where: { id: folderId },
            data: { familyId },
          })

          await tx.share.deleteMany({
            where: {
              familyId,
              folderId,
              token: null,
              recipientId: null,
            },
          })
        }

        if (fileId) {
          await tx.file.update({
            where: { id: fileId },
            data: { familyId },
          })

          await tx.share.deleteMany({
            where: {
              familyId,
              fileId,
              token: null,
              recipientId: null,
            },
          })
        }
      }

      const createdShare = await tx.share.create({
        data: {
          createdBy: user.id,
          recipientId,
          fileId: fileId ?? null,
          folderId: folderId ?? null,
          familyId: type === 'FAMILY' ? familyId : null,
          permission,
          token,
          expiresAt: expiration,
        },
      })

      if (type === 'USER' && recipientId) {
        const recipientSettings = await tx.userSettings.findUnique({
          where: { userId: recipientId },
          select: { notifyShares: true },
        })

        if (recipientSettings?.notifyShares !== false) {
          await tx.notification.create({
            data: {
              userId: recipientId,
              type: 'SHARE_INVITATION',
              title: 'Something was shared with you',
              message: `${user.name} shared "${resourceName}" with you.`,
              link: '/dashboard/shared',
            },
          })
        }
      }

      if (type === 'FAMILY' && familyId) {
        const family = await tx.family.findUnique({
          where: { id: familyId },
          select: {
            ownerId: true,
            owner: {
              select: {
                isActive: true,
                settings: {
                  select: { notifyFamily: true },
                },
              },
            },
            members: {
              where: {
                user: { isActive: true },
              },
              select: {
                userId: true,
                user: {
                  select: {
                    settings: {
                      select: { notifyFamily: true },
                    },
                  },
                },
              },
            },
          },
        })

        if (family) {
          const recipientIds = new Set<string>()

          if (
            family.ownerId !== user.id &&
            family.owner.isActive &&
            family.owner.settings?.notifyFamily !== false
          ) {
            recipientIds.add(family.ownerId)
          }

          for (const member of family.members) {
            if (
              member.userId !== user.id &&
              member.user.settings?.notifyFamily !== false
            ) {
              recipientIds.add(member.userId)
            }
          }

          if (recipientIds.size > 0) {
            await tx.notification.createMany({
              data: Array.from(recipientIds).map((userId) => ({
                userId,
                type: 'SHARE_INVITATION',
                title: 'Family content shared',
                message: `${user.name} shared "${resourceName}" with your family.`,
                link: '/dashboard/family',
              })),
            })
          }
        }
      }

      return createdShare
    })

    return NextResponse.json(
      {
        message: 'Share created successfully',
        share: {
          id: share.id,
          type,
          permission: share.permission,
          createdAt: share.createdAt,
          expiresAt: share.expiresAt,
          token: share.token,
          recipient: recipientId
            ? {
                id: recipientId,
                name: recipientName,
                email: recipientEmail?.trim().toLowerCase(),
              }
            : null,
          shareUrl: token
            ? `${req.nextUrl.origin}/share/${token}`
            : null,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    return handleError(error)
  }
}

/**
 * DELETE: Revoke a share.
 *
 * Link shares and direct user shares can only be revoked
 * by their creator. Family shares can only be revoked
 * by the actual active Family Owner.
 */
export async function DELETE(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()
    const shareId = req.nextUrl.searchParams.get('shareId')

    if (!shareId) {
      return NextResponse.json(
        { error: 'Share ID is required' },
        { status: 400 }
      )
    }

    const share = await prisma.share.findUnique({
      where: { id: shareId },
      select: {
        id: true,
        createdBy: true,
        token: true,
        familyId: true,
        recipientId: true,
      },
    })

    if (!share) {
      return NextResponse.json(
        { error: 'Share not found' },
        { status: 404 }
      )
    }

    if (share.familyId && !share.token) {
      const family = await prisma.family.findUnique({
        where: { id: share.familyId },
        select: {
          ownerId: true,
          owner: {
            select: { isActive: true },
          },
        },
      })

      if (
        !family ||
        family.ownerId !== user.id ||
        !family.owner.isActive
      ) {
        return NextResponse.json(
          {
            error: 'Only the active Family Owner can revoke family sharing',
          },
          { status: 403 }
        )
      }
    } else if (share.createdBy !== user.id) {
      return NextResponse.json(
        { error: 'You cannot revoke this share' },
        { status: 403 }
      )
    }

    await prisma.$transaction(async (tx) => {
      await tx.share.delete({
        where: { id: shareId },
      })

      if (share.recipientId) {
        await tx.notification.create({
          data: {
            userId: share.recipientId,
            type: 'SHARE_INVITATION',
            title: 'Shared access revoked',
            message: 'The owner has removed your access to a shared resource.',
            link: '/dashboard/shared',
          },
        })
      }
    })

    return NextResponse.json({
      message: 'Share access revoked successfully',
    })
  } catch (error) {
    return handleError(error)
  }
}
