import {
  handleAssistantRequest,
} from '@/lib/assistant-handler'
import {
  getMaintenanceApiResponse,
} from '@/lib/maintenance'
import {
  createRateLimiter,
} from '@/lib/assistant-security'
import { getCurrentUser } from '@/lib/auth'
import { getRequestIp } from '@/lib/request-ip'
import { NextRequest } from 'next/server'

export const runtime = 'nodejs'

const publicRateLimiter = createRateLimiter({
  limit: 5,
  windowMs: 60 * 1000,
})

const authenticatedRateLimiter = createRateLimiter({
  limit: 10,
  windowMs: 60 * 1000,
})

export async function POST(req: NextRequest) {
  return handleAssistantRequest(req, {
    getMaintenanceResponse:
      getMaintenanceApiResponse,
    getCurrentUser,
    getApiKey: () => process.env.GROQ_API_KEY,
    getTokenSecret:
      () => process.env.ASSISTANT_TOKEN_SECRET,
    fetchGroq: (url, init) => fetch(url, init),
    getRequestIp,
    publicRateLimiter,
    authenticatedRateLimiter,
    now: Date.now,
  })
}
