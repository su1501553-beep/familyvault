
import { FamilyRole, SharePermission } from '@prisma/client'
import { prisma } from '@/lib/db'

type FamilyMembership = {
  familyId: string
  role: FamilyRole
}

export type FamilyResourceAccess = {
  familyId: string
  role: FamilyRole
  permission: SharePermission
  sharedFolderId: string | null
}

export type DirectResourceAccess = {
  permission: SharePermission
  sharedFolderId: string | null
}

type FolderNode = {
  id: string
  parentId: string | null
  familyId: string | null
}

const permissionRank: Record<SharePermission, number> = {
  VIEW: 1,
  CONTRIBUTE: 2,
  MANAGE: 3,
}

function getMostRestrictivePermission(
  permissions: SharePermission[]
): SharePermission | null {
  if (permissions.length === 0) return null

  return permissions.reduce((lowest, current) =>
    permissionRank[current] < permissionRank[lowest]
      ? current
      : lowest
  )
}

function getStrongestPermission(
  permissions: SharePermission[]
): SharePermission | null {
  if (permissions.length === 0) return null

  return permissions.reduce((strongest, current) =>
    permissionRank[current] > permissionRank[strongest]
      ? current
      : strongest
  )
}

export async function getFamilyMembership(
  familyId: string,
  userId: string
): Promise<FamilyMembership | null> {
  const family = await prisma.family.findUnique({
    where: { id: familyId },
    select: {
      id: true,
      ownerId: true,
      owner: {
        select: { isActive: true },
      },
      members: {
        where: { userId },
        select: {
          role: true,
          user: {
            select: { isActive: true },
          },
        },
        take: 1,
      },
    },
  })

  if (!family) return null

  if (family.ownerId === userId) {
    if (!family.owner.isActive) return null

    return {
      familyId: family.id,
      role: FamilyRole.OWNER,
    }
  }

  const membership = family.members[0]

  if (!membership || !membership.user.isActive) {
    return null
  }

  return {
    familyId: family.id,
    role:
      membership.role === FamilyRole.OWNER
        ? FamilyRole.VIEWER
        : membership.role,
  }
}

async function isActiveUser(userId: string): Promise<boolean> {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      isActive: true,
    },
    select: { id: true },
  })

  return user !== null
}

/**
 * Returns the target folder followed by its parents.
 * Returns null if the hierarchy is invalid, missing, or cyclic.
 */
async function getFolderAncestors(
  folderId: string
): Promise<FolderNode[] | null> {
  const ancestors: FolderNode[] = []
  const visited = new Set<string>()

  let currentId: string | null = folderId

  while (currentId && ancestors.length < 100) {
    if (visited.has(currentId)) return null

    visited.add(currentId)

    const folder: FolderNode | null =
      await prisma.folder.findUnique({
        where: { id: currentId },
        select: {
          id: true,
          parentId: true,
          familyId: true,
        },
      })

    if (!folder) return null

    ancestors.push(folder)
    currentId = folder.parentId
  }

  if (currentId !== null) return null

  return ancestors
}

function resolveFamilyId(
  folders: FolderNode[],
  resourceFamilyId?: string | null
): string | null {
  const familyIds = new Set<string>()

  if (resourceFamilyId) {
    familyIds.add(resourceFamilyId)
  }

  for (const folder of folders) {
    if (folder.familyId) {
      familyIds.add(folder.familyId)
    }
  }

  if (familyIds.size !== 1) return null

  return Array.from(familyIds)[0]
}

async function findFolderShare(
  familyId: string,
  ancestors: FolderNode[]
): Promise<{
  folderId: string
  permission: SharePermission
} | null> {
  if (ancestors.length === 0) return null

  const now = new Date()

  const shares = await prisma.share.findMany({
    where: {
      familyId,
      folderId: {
        in: ancestors.map((folder) => folder.id),
      },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
    select: {
      folderId: true,
      permission: true,
    },
  })

  if (shares.length === 0) return null

  // Ancestors are ordered from the target folder to its root.
  const closestSharedFolder = ancestors.find((ancestor) =>
    shares.some((share) => share.folderId === ancestor.id)
  )

  if (!closestSharedFolder) return null

  const permission = getMostRestrictivePermission(
    shares.map((share) => share.permission)
  )

  if (!permission) return null

  return {
    folderId: closestSharedFolder.id,
    permission,
  }
}

function getEffectivePermission(
  role: FamilyRole,
  sharedPermission: SharePermission
): SharePermission {
  if (role === FamilyRole.OWNER) {
    return SharePermission.MANAGE
  }

  let roleLimit: SharePermission

  switch (role) {
    case FamilyRole.FOLDER_MANAGER:
      roleLimit = SharePermission.MANAGE
      break

    case FamilyRole.CONTRIBUTOR:
      roleLimit = SharePermission.CONTRIBUTE
      break

    default:
      roleLimit = SharePermission.VIEW
      break
  }

  return permissionRank[roleLimit] <=
    permissionRank[sharedPermission]
    ? roleLimit
    : sharedPermission
}

export async function getFamilyFolderAccess(
  folderId: string,
  userId: string
): Promise<FamilyResourceAccess | null> {
  const ancestors = await getFolderAncestors(folderId)

  if (!ancestors) return null

  const familyId = resolveFamilyId(ancestors)

  if (!familyId) return null

  const membership = await getFamilyMembership(
    familyId,
    userId
  )

  if (!membership) return null

  const share = await findFolderShare(
    familyId,
    ancestors
  )

  if (!share) return null

  return {
    familyId,
    role: membership.role,
    permission: getEffectivePermission(
      membership.role,
      share.permission
    ),
    sharedFolderId: share.folderId,
  }
}

export async function getFamilyFileAccess(
  fileId: string,
  userId: string
): Promise<FamilyResourceAccess | null> {
const file = await prisma.file.findFirst({
  where: {
    id: fileId,
    status: 'ACTIVE',
    uploadCompletedAt: { not: null },
  },
  select: {
    id: true,
    familyId: true,
    folderId: true,
  },
})
  if (!file) return null

  const ancestors = file.folderId
    ? await getFolderAncestors(file.folderId)
    : []

  if (!ancestors) return null

  const familyId = resolveFamilyId(
    ancestors,
    file.familyId
  )

  if (!familyId) return null

  const membership = await getFamilyMembership(
    familyId,
    userId
  )

  if (!membership) return null

  const now = new Date()

  const [directShares, folderShare] = await Promise.all([
    prisma.share.findMany({
      where: {
        fileId: file.id,
        familyId,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
      select: {
        permission: true,
      },
    }),
    findFolderShare(familyId, ancestors),
  ])

  const permissions: SharePermission[] = [
    ...directShares.map((share) => share.permission),
  ]

  if (folderShare) {
    permissions.push(folderShare.permission)
  }

  const sharedPermission =
    getMostRestrictivePermission(permissions)

  if (!sharedPermission) return null

  return {
    familyId,
    role: membership.role,
    permission: getEffectivePermission(
      membership.role,
      sharedPermission
    ),
    sharedFolderId: folderShare?.folderId ?? null,
  }
}

/**
 * DIRECT SHARING
 *
 * Direct shares do not require family membership.
 * Folder grants are inherited by nested folders and files.
 */

async function findDirectFolderShare(
  ancestors: FolderNode[],
  userId: string
): Promise<{
  folderId: string
  permission: SharePermission
} | null> {
  if (ancestors.length === 0) return null

  const now = new Date()

  const shares = await prisma.share.findMany({
    where: {
      recipientId: userId,
      folderId: {
        in: ancestors.map((folder) => folder.id),
      },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
    select: {
      folderId: true,
      permission: true,
    },
  })

  if (shares.length === 0) return null

  const closestSharedFolder = ancestors.find((ancestor) =>
    shares.some((share) => share.folderId === ancestor.id)
  )

  if (!closestSharedFolder) return null

  const permission = getStrongestPermission(
    shares.map((share) => share.permission)
  )

  if (!permission) return null

  return {
    folderId: closestSharedFolder.id,
    permission,
  }
}

export async function getDirectFolderAccess(
  folderId: string,
  userId: string
): Promise<DirectResourceAccess | null> {
  if (!(await isActiveUser(userId))) return null

  const ancestors = await getFolderAncestors(folderId)

  if (!ancestors) return null

  const share = await findDirectFolderShare(
    ancestors,
    userId
  )

  if (!share) return null

  return {
    permission: share.permission,
    sharedFolderId: share.folderId,
  }
}

export async function getDirectFileAccess(
  fileId: string,
  userId: string
): Promise<DirectResourceAccess | null> {
  if (!(await isActiveUser(userId))) return null

const file = await prisma.file.findFirst({
  where: {
    id: fileId,
    status: 'ACTIVE',
    uploadCompletedAt: { not: null },
  },
  select: {
    id: true,
    folderId: true,
  },
})

  if (!file) return null

  const now = new Date()

  const [directFileShares, ancestors] = await Promise.all([
    prisma.share.findMany({
      where: {
        fileId: file.id,
        recipientId: userId,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
      select: {
        permission: true,
      },
    }),
    file.folderId
      ? getFolderAncestors(file.folderId)
      : Promise.resolve([] as FolderNode[]),
  ])

  if (!ancestors) return null

  const folderShare = await findDirectFolderShare(
    ancestors,
    userId
  )

  const permissions: SharePermission[] = [
    ...directFileShares.map((share) => share.permission),
  ]

  if (folderShare) {
    permissions.push(folderShare.permission)
  }

  const permission = getStrongestPermission(permissions)

  if (!permission) return null

  return {
    permission,
    sharedFolderId: folderShare?.folderId ?? null,
  }
}

export function canViewFamilyResource(
  access: FamilyResourceAccess | null
): boolean {
  return access !== null &&
    permissionRank[access.permission] >=
      permissionRank[SharePermission.VIEW]
}

export function canContributeToFamilyResource(
  access: FamilyResourceAccess | null
): boolean {
  return access !== null &&
    permissionRank[access.permission] >=
      permissionRank[SharePermission.CONTRIBUTE]
}

export function canManageFamilyResource(
  access: FamilyResourceAccess | null
): boolean {
  return access !== null &&
    access.permission === SharePermission.MANAGE
}

export function canViewDirectResource(
  access: DirectResourceAccess | null
): boolean {
  return access !== null &&
    permissionRank[access.permission] >=
      permissionRank[SharePermission.VIEW]
}

export function canContributeToDirectResource(
  access: DirectResourceAccess | null
): boolean {
  return access !== null &&
    permissionRank[access.permission] >=
      permissionRank[SharePermission.CONTRIBUTE]
}

export function canManageDirectResource(
  access: DirectResourceAccess | null
): boolean {
  return access !== null &&
    access.permission === SharePermission.MANAGE
}
