import 'server-only'

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export type GoogleAuthFlow = 'signin' | 'signup' | 'link'
export type GoogleAuthPortal = 'user' | 'admin'

export type GoogleAuthContext = {
  state: string
  flow: GoogleAuthFlow
  portal: GoogleAuthPortal
  invitationToken?: string
  linkUserId?: string
}

export function getGoogleSignInConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const redirectUri = process.env.GOOGLE_AUTH_REDIRECT_URI

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('GOOGLE_AUTH_NOT_CONFIGURED')
  }

  const callback = new URL(redirectUri)
  if (
    !['https:', 'http:'].includes(callback.protocol) ||
    callback.pathname !== '/api/auth/google/callback' ||
    callback.search ||
    callback.hash ||
    (process.env.NODE_ENV === 'production' && callback.protocol !== 'https:')
  ) {
    throw new Error('GOOGLE_AUTH_REDIRECT_URI_INVALID')
  }

  return { clientId, clientSecret, redirectUri: callback.toString() }
}

export function createGoogleOAuthRequest(context: Omit<GoogleAuthContext, 'state'>) {
  const { clientId, clientSecret, redirectUri } = getGoogleSignInConfig()
  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  const fullContext: GoogleAuthContext = { ...context, state }
  const encodedContext = Buffer.from(JSON.stringify(fullContext)).toString('base64url')
  const signature = createHmac('sha256', clientSecret).update(encodedContext).digest('base64url')

  const authorizationUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authorizationUrl.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()

  return {
    authorizationUrl,
    state,
    verifier,
    signedContext: `${encodedContext}.${signature}`,
  }
}

export function readGoogleOAuthContext(value: string | undefined): GoogleAuthContext | null {
  if (!value) return null
  const [encodedContext, signature, extra] = value.split('.')
  if (!encodedContext || !signature || extra) return null

  try {
    const { clientSecret } = getGoogleSignInConfig()
    const expected = createHmac('sha256', clientSecret).update(encodedContext).digest()
    const received = Buffer.from(signature, 'base64url')
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null

    const context = JSON.parse(Buffer.from(encodedContext, 'base64url').toString('utf8')) as Partial<GoogleAuthContext>
    if (
      typeof context.state !== 'string' ||
      !['signin', 'signup', 'link'].includes(context.flow ?? '') ||
      !['user', 'admin'].includes(context.portal ?? '') ||
      (context.invitationToken !== undefined && typeof context.invitationToken !== 'string') ||
      (context.flow === 'signup' && context.portal === 'admin') ||
      (context.flow === 'link' && (typeof context.linkUserId !== 'string' || !context.linkUserId)) ||
      (context.flow !== 'link' && context.linkUserId !== undefined)
    ) return null

    return context as GoogleAuthContext
  } catch {
    return null
  }
}

export async function exchangeGoogleCode(code: string, verifier: string) {
  const { clientId, clientSecret, redirectUri } = getGoogleSignInConfig()
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code_verifier: verifier,
  })

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  if (!tokenResponse.ok) throw new Error('GOOGLE_TOKEN_EXCHANGE_FAILED')

  const tokenData = await tokenResponse.json() as { access_token?: unknown; token_type?: unknown }
  if (typeof tokenData.access_token !== 'string' || tokenData.token_type !== 'Bearer') {
    throw new Error('GOOGLE_TOKEN_EXCHANGE_FAILED')
  }

  const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  if (!profileResponse.ok) throw new Error('GOOGLE_PROFILE_FAILED')

  const profile = await profileResponse.json() as {
    sub?: unknown
    email?: unknown
    email_verified?: unknown
    name?: unknown
    picture?: unknown
  }
  if (
    typeof profile.sub !== 'string' ||
    !profile.sub ||
    typeof profile.email !== 'string' ||
    !profile.email.includes('@') ||
    profile.email_verified !== true
  ) throw new Error('GOOGLE_EMAIL_NOT_VERIFIED')

  return {
    googleId: profile.sub,
    email: profile.email.trim().toLowerCase(),
    name: typeof profile.name === 'string' && profile.name.trim()
      ? profile.name.trim().slice(0, 100)
      : profile.email.split('@')[0].slice(0, 100),
    picture: typeof profile.picture === 'string' ? profile.picture : null,
  }
}
