import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { prisma } from './db'

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get('session_token')?.value
  if (!token) return null

  const session = await prisma.session.findUnique({
    where: { sessionToken: token },
    include: { user: true },
  })

  if (!session || session.expiresAt < new Date()) return null
  return session
}

export async function getCurrentUser() {
  const session = await getSession()
  return session?.user ?? null
}

export async function requireAuth() {
  const user = await getCurrentUser()
  if (!user) throw new Error('UNAUTHORIZED')
  return user
}

export async function requireAdmin() {
  const user = await requireAuth()
  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') throw new Error('FORBIDDEN')
  return user
}

export function generateToken(length = 32): string {
  return randomBytes(Math.ceil(length * 3 / 4)).toString('base64url').slice(0, length)
}

export function hashPassword(password: string): Promise<string> {
  // bcrypt is used at runtime — import dynamically to avoid edge issues
  return import('bcryptjs').then(({ hash }) => hash(password, 12))
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return import('bcryptjs').then(({ compare }) => compare(password, hash))
}
