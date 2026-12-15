
import { getMaintenanceApiResponse } from '@/lib/maintenance'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import {
  getFamilyFolderAccess,
  getDirectFolderAccess,
  canContributeToFamilyResource,
  canContributeToDirectResource,
  canViewFamilyResource,
  canViewDirectResource,
} from '@/lib/family-permissions'

const createFolderSchema = z.object({
  name: z.string().trim().min(1).max(255),
  parentId: z.string().trim().min(1).optional(),
  color: z.string().trim().max(50).optional(),
})

const renameFolderSchema = z.object({
  folderId: z.string().trim().min(1),
  name: z.string().trim().min(1).max(255),
})

function handleError(err: unknown, label: string) {
  if (
    err instanceof Error &&
    err.message === 'UNAUTHORIZED'
  ) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401 }
    )
  }

  console.error(`[folders ${label}]`, err)

  return NextResponse.json(
    { error: 'Internal server error.' },
    { status: 500 }
  )
}

/**
 * GET
 *
 * Lists:
 * - Personal root folders.
 * - Family-shared root folders.
 * - Root folders directly shared with this user.
 *
 * Nested folder access is inherited from an accessible parent
 * folder, but each returned folder is checked independently.
 */
async function getFolderTreeIds(rootIds: string[]): Promise<string[]> {
  const folderIds = new Set<string>()
  let frontier = [...new Set(rootIds)]

  for (const id of frontier) {
    folderIds.add(id)
  }

  for (let depth = 0; frontier.length > 0 && depth < 100; depth++) {
    const children = await prisma.folder.findMany({
      where: {
        parentId: { in: frontier },
      },
      select: { id: true },
    })

    const nextFrontier: string[] = []

    for (const child of children) {
      if (!folderIds.has(child.id)) {
        folderIds.add(child.id)
        nextFrontier.push(child.id)
      }
    }

    frontier = nextFrontier
  }

  return [...folderIds]
}

export async function GET(req: NextRequest) {
  try {
    const maintenance = await getMaintenanceApiResponse()
if (maintenance) return maintenance
    const user = await requireAuth()

    const parentId =
      new URL(req.url).searchParams.get('parentId') ?? null

      const search = new URL(req.url).searchParams.get('search')?.trim() ?? ''

// GLOBAL FOLDER SEARCH
if (search) {
  if (search.length > 100) {
    return NextResponse.json(
      { error: 'Search query must not exceed 100 characters.' },
      { status: 400 }
    )
  }

  // Find families where the current user is an active owner/member.
  const families = await prisma.family.findMany({
    where: {
      owner: { isActive: true },
      OR: [
        { ownerId: user.id },
        {
          members: {
            some: {
              userId: user.id,
              user: { isActive: true },
            },
          },
        },
      ],
    },
    select: { id: true },
  })

  const familyIds = families.map((family) => family.id)

  // Find active family-shared folder roots.
  const familyShares = familyIds.length
    ? await prisma.share.findMany({
        where: {
          familyId: { in: familyIds },
          folderId: { not: null },
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } },
          ],
        },
        select: { folderId: true },
      })
    : []

  // Find active folders directly shared with this user.
  const directShares = await prisma.share.findMany({
    where: {
      recipientId: user.id,
      folderId: { not: null },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } },
      ],
    },
    select: { folderId: true },
  })

  const sharedRootIds = [
    ...familyShares.map((share) => share.folderId),
    ...directShares.map((share) => share.folderId),
  ].filter((id): id is string => Boolean(id))

  const sharedFolderIds = await getFolderTreeIds(sharedRootIds)

  // Search only folders that could belong to this user's accessible scope.
  const candidateFolders = await prisma.folder.findMany({
    where: {
      name: {
        contains: search,
        mode: 'insensitive',
      },
      OR: [
        { userId: user.id },
        ...(familyIds.length
          ? [{ familyId: { in: familyIds } }]
          : []),
        ...(sharedFolderIds.length
          ? [{ id: { in: sharedFolderIds } }]
          : []),
      ],
    },
    orderBy: { name: 'asc' },
  })

  // Verify access individually before returning search results.
  const accessResults = await Promise.all(
    candidateFolders.map(async (folder) => {
      if (folder.userId === user.id) {
        return folder
      }

      const [familyAccess, directAccess] = await Promise.all([
        getFamilyFolderAccess(folder.id, user.id),
        getDirectFolderAccess(folder.id, user.id),
      ])

      if (
        canViewFamilyResource(familyAccess) ||
        canViewDirectResource(directAccess)
      ) {
        return {
          ...folder,
          ...(familyAccess
            ? {
                familyAccess: {
                  role: familyAccess.role,
                  permission: familyAccess.permission,
                  sharedFolderId: familyAccess.sharedFolderId,
                },
              }
            : {}),
          ...(directAccess
            ? {
                directAccess: {
                  permission: directAccess.permission,
                  sharedFolderId: directAccess.sharedFolderId,
                },
              }
            : {}),
        }
      }

      return null
    })
  )

  return NextResponse.json({
    folders: accessResults.filter(
      (folder): folder is NonNullable<typeof folder> => folder !== null
    ),
  })
}

    // ROOT FOLDERS
    if (!parentId) {
      const personalFolders = await prisma.folder.findMany({
        where: {
          userId: user.id,
          parentId: null,
        },
        orderBy: {
          name: 'asc',
        },
      })

      // Find families where the current user is an active owner/member.
      const families = await prisma.family.findMany({
        where: {
          owner: {
            isActive: true,
          },
          OR: [
            { ownerId: user.id },
            {
              members: {
                some: {
                  userId: user.id,
                  user: {
                    isActive: true,
                  },
                },
              },
            },
          ],
        },
        select: {
          id: true,
        },
      })

      const familyIds = families.map((family) => family.id)

      // Find active family shares on root-level folders.
      const familyShares = familyIds.length > 0
        ? await prisma.share.findMany({
            where: {
              familyId: {
                in: familyIds,
              },
              folderId: {
                not: null,
              },
              OR: [
                { expiresAt: null },
                { expiresAt: { gt: new Date() } },
              ],
              folder: {
                parentId: null,
              },
            },
            select: {
              folderId: true,
            },
          })
        : []

      // Find active direct shares on root-level folders.
      const directShares = await prisma.share.findMany({
        where: {
          recipientId: user.id,
          folderId: {
            not: null,
          },
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } },
          ],
          folder: {
            parentId: null,
          },
        },
        select: {
          folderId: true,
        },
      })

      const sharedFolderIds = [
        ...new Set([
          ...familyShares
            .map((share) => share.folderId)
            .filter((id): id is string => Boolean(id)),
          ...directShares
            .map((share) => share.folderId)
            .filter((id): id is string => Boolean(id)),
        ]),
      ]

      const sharedFolders = sharedFolderIds.length > 0
        ? await prisma.folder.findMany({
            where: {
              id: {
                in: sharedFolderIds,
              },
              parentId: null,
              NOT: {
                userId: user.id,
              },
            },
            orderBy: {
              name: 'asc',
            },
          })
        : []

      // Check each shared folder using the appropriate permission system.
      const accessibleSharedFolders = []

      for (const folder of sharedFolders) {
        const [familyAccess, directAccess] = await Promise.all([
          getFamilyFolderAccess(folder.id, user.id),
          getDirectFolderAccess(folder.id, user.id),
        ])

        if (
          canViewFamilyResource(familyAccess) ||
          canViewDirectResource(directAccess)
        ) {
          accessibleSharedFolders.push({
            ...folder,

            ...(familyAccess
              ? {
                  familyAccess: {
                    role: familyAccess.role,
                    permission: familyAccess.permission,
                    sharedFolderId: familyAccess.sharedFolderId,
                  },
                }
              : {}),

            ...(directAccess
              ? {
                  directAccess: {
                    permission: directAccess.permission,
                    sharedFolderId: directAccess.sharedFolderId,
                  },
                }
              : {}),
          })
        }
      }

      return NextResponse.json({
        folders: [
          ...personalFolders,
          ...accessibleSharedFolders,
        ],
      })
    }

    // NESTED FOLDERS
    const parent = await prisma.folder.findUnique({
      where: {
        id: parentId,
      },
      select: {
        id: true,
        userId: true,
      },
    })

    if (!parent) {
      return NextResponse.json(
        { error: 'Parent folder not found.' },
        { status: 404 }
      )
    }

    const isOwner = parent.userId === user.id

    if (!isOwner) {
      const [familyAccess, directAccess] = await Promise.all([
        getFamilyFolderAccess(parentId, user.id),
        getDirectFolderAccess(parentId, user.id),
      ])

      if (
        !canViewFamilyResource(familyAccess) &&
        !canViewDirectResource(directAccess)
      ) {
        return NextResponse.json(
          { error: 'You do not have access to this folder.' },
          { status: 403 }
        )
      }
    }

    // The parent folder was verified above.
    const folders = await prisma.folder.findMany({
      where: {
        parentId,
      },
      orderBy: {
        name: 'asc',
      },
    })

    // Owners can see the children of their own folder.
    if (isOwner) {
      return NextResponse.json({ folders })
    }

    // For shared folders, verify access to every returned child.
    const accessibleFolders = []

    for (const folder of folders) {
      const [familyAccess, directAccess] = await Promise.all([
        getFamilyFolderAccess(folder.id, user.id),
        getDirectFolderAccess(folder.id, user.id),
      ])

      if (
        canViewFamilyResource(familyAccess) ||
        canViewDirectResource(directAccess)
      ) {
        accessibleFolders.push({
          ...folder,

          ...(familyAccess
            ? {
                familyAccess: {
                  role: familyAccess.role,
                  permission: familyAccess.permission,
                  sharedFolderId: familyAccess.sharedFolderId,
                },
              }
            : {}),

          ...(directAccess
            ? {
                directAccess: {
                  permission: directAccess.permission,
                  sharedFolderId: directAccess.sharedFolderId,
                },
              }
            : {}),
        })
      }
    }

    return NextResponse.json({
      folders: accessibleFolders,
    })
  } catch (err) {
    return handleError(err, 'GET')
  }
}

/**
 * POST
 *
 * Creates a personal folder or a subfolder inside a folder
 * where the current user has CONTRIBUTOR-level access.
 *
 * The new folder remains owned by the user who creates it.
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
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      )
    }

    const result = createFolderSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid folder information.' },
        { status: 400 }
      )
    }

    const { name, parentId, color } = result.data

    let familyId: string | null = null

    if (parentId) {
      const parent = await prisma.folder.findUnique({
        where: {
          id: parentId,
        },
        select: {
          id: true,
          userId: true,
          familyId: true,
        },
      })

      if (!parent) {
        return NextResponse.json(
          {
            error: 'Parent folder not found or access denied.',
          },
          { status: 404 }
        )
      }

      if (parent.userId === user.id) {
        // Preserve the family association when the owner creates a child.
        familyId = parent.familyId
      } else {
        const [familyAccess, directAccess] = await Promise.all([
          getFamilyFolderAccess(parentId, user.id),
          getDirectFolderAccess(parentId, user.id),
        ])

        const canContribute =
          canContributeToFamilyResource(familyAccess) ||
          canContributeToDirectResource(directAccess)

        if (!canContribute) {
          return NextResponse.json(
            {
              error:
                'You do not have permission to create folders here.',
            },
            { status: 403 }
          )
        }

        // Preserve the parent's family association if it has one.
        // Direct sharing itself does not require family membership.
        familyId = familyAccess?.familyId ?? parent.familyId
      }
    }

    const folder = await prisma.folder.create({
      data: {
        name,
        userId: user.id,
        parentId: parentId ?? null,
        familyId,
        color: color || null,
      },
    })

    return NextResponse.json(
      { folder },
      { status: 201 }
    )
  } catch (err) {
    return handleError(err, 'POST')
  }
}

/**
 * PATCH
 *
 * Renaming:
 * - Original folder owner: allowed.
 * - Actual Family Owner: allowed for accessible family folders.
 * - Direct recipients: cannot rename another user's folder.
 * - Other family roles: denied for now.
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
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      )
    }

    const result = renameFolderSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Please provide a valid folder ID and name.',
        },
        { status: 400 }
      )
    }

    const { folderId, name } = result.data

    const existingFolder = await prisma.folder.findUnique({
      where: {
        id: folderId,
      },
      select: {
        id: true,
        userId: true,
      },
    })

    if (!existingFolder) {
      return NextResponse.json(
        { error: 'Folder not found.' },
        { status: 404 }
      )
    }

    const isOwner = existingFolder.userId === user.id

    if (!isOwner) {
      const access = await getFamilyFolderAccess(
        folderId,
        user.id
      )

      if (!access) {
        return NextResponse.json(
          {
            error:
              'Only the folder owner or Family Owner can rename this folder.',
          },
          { status: 403 }
        )
      }

      // Until individual Folder Manager assignments are implemented,
      // only the actual Family Owner can rename another user's folder.
      if (access.role !== 'OWNER') {
        return NextResponse.json(
          {
            error:
              'Only the folder owner or Family Owner can rename this folder.',
          },
          { status: 403 }
        )
      }
    }

    const folder = await prisma.folder.update({
      where: {
        id: existingFolder.id,
      },
      data: {
        name,
      },
    })

    return NextResponse.json({
      message: 'Folder renamed successfully.',
      folder,
    })
  } catch (err) {
    return handleError(err, 'PATCH')
  }
}
