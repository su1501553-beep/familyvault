import 'server-only'

import { isIP } from 'node:net'
import type { NextRequest } from 'next/server'

/**
 * Vercel terminates the public connection and supplies these headers. Do not
 * trust caller-supplied forwarding headers in other environments unless a
 * trusted proxy has been configured explicitly.
 */
export function getRequestIp(request: NextRequest): string | null {
  if (process.env.VERCEL !== '1') return null

  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp && isIP(realIp)) return realIp

  const forwardedFor = request.headers.get('x-forwarded-for')
  if (!forwardedFor) return null

  const candidates = forwardedFor.split(',').map(value => value.trim())
  // The first address is the original client address in Vercel's forwarded chain.
  const clientIp = candidates[0]
  return clientIp && isIP(clientIp) ? clientIp : null
}
