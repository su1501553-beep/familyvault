
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { google } from 'googleapis'

import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import {
  getGoogleOAuthClient,
  GOOGLE_DRIVE_SCOPE,
} from '@/lib/google/oauth'
import { encryptGoogleToken } from '@/lib/google/encryption'

export const runtime = 'nodejs'

function dashboardRedirect(
  request: NextRequest,
  result: string
) {
  const url = new URL('/dashboard/profile', request.url)

  url.searchParams.set('googleDrive', result)

  const response = NextResponse.redirect(url)

  response.cookies.set('google_oauth_state', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/integrations/google-drive',
    maxAge: 0,
  })

  return response
}

function validState(
  received: string,
  stored: string
): boolean {
  const receivedBuffer = Buffer.from(received)
  const storedBuffer = Buffer.from(stored)

  return (
    receivedBuffer.length === storedBuffer.length &&
    timingSafeEqual(receivedBuffer, storedBuffer)
  )
}

export async function GET(request: NextRequest) {
  try {
    // 1. Verify the FamilyVault user
    const user = await getCurrentUser()

    if (!user) {
      console.error('[Google Drive] FamilyVault user not authenticated')
      return dashboardRedirect(request, 'unauthorized')
    }

    // 2. Read Google callback parameters
    const state = request.nextUrl.searchParams.get('state')
    const code = request.nextUrl.searchParams.get('code')
    const oauthError = request.nextUrl.searchParams.get('error')

    // 3. Validate OAuth state and user binding
    const storedCookie =
      request.cookies.get('google_oauth_state')?.value

    const stateParts = storedCookie?.split('.')

    const storedState = stateParts?.[0]
    const storedUserId = stateParts?.[1]

    if (
      !state ||
      !storedState ||
      !storedUserId ||
      stateParts?.length !== 2 ||
      storedUserId !== user.id ||
      !validState(state, storedState)
    ) {
      console.error('[Google Drive] OAuth state validation failed')
      return dashboardRedirect(request, 'invalid_state')
    }

    // 4. Handle Google authorization errors
    if (oauthError) {
      console.error('[Google Drive] Authorization denied:', oauthError)
      return dashboardRedirect(request, 'denied')
    }

    if (!code) {
      console.error('[Google Drive] Authorization code missing')
      return dashboardRedirect(request, 'missing_code')
    }

    // 5. Exchange authorization code for tokens
    const oauthClient = getGoogleOAuthClient()

    const { tokens } = await oauthClient.getToken(code)

    oauthClient.setCredentials(tokens)

    if (!tokens.access_token) {
      console.error('[Google Drive] Access token missing')
      return dashboardRedirect(request, 'missing_access_token')
    }

    // 6. Retrieve Google account information
    const oauth2 = google.oauth2({
      version: 'v2',
      auth: oauthClient,
    })

    const { data: googleProfile } =
      await oauth2.userinfo.get()

    if (!googleProfile.id || !googleProfile.email) {
      console.error('[Google Drive] Google profile incomplete')
      return dashboardRedirect(request, 'profile_error')
    }

    // 7. Verify permissions granted by Google
    const tokenInfo = await oauthClient.getTokenInfo(
      tokens.access_token
    )

    const grantedScopes = tokenInfo.scopes ?? []

    console.log('[Google Drive] Granted scopes:', grantedScopes)

    if (!grantedScopes.includes(GOOGLE_DRIVE_SCOPE)) {
      console.error('[Google Drive] Required Drive scope not granted')
      return dashboardRedirect(request, 'missing_scope')
    }

    // 8. Find an existing connection
    const existingConnection =
      await prisma.googleDriveConnection.findUnique({
        where: {
          userId: user.id,
        },
      })

    // 9. Preserve the refresh token only for the same Google account
    let encryptedRefreshToken =
      existingConnection?.googleUserId === googleProfile.id
        ? existingConnection.encryptedRefreshToken
        : null

    if (tokens.refresh_token) {
      encryptedRefreshToken = encryptGoogleToken(
        tokens.refresh_token
      )
    }

    if (!encryptedRefreshToken) {
      console.error('[Google Drive] Refresh token missing')
      return dashboardRedirect(request, 'missing_refresh_token')
    }

    // 10. Save the encrypted connection
    await prisma.googleDriveConnection.upsert({
      where: {
        userId: user.id,
      },
      create: {
        userId: user.id,
        googleUserId: googleProfile.id,
        googleEmail: googleProfile.email,
        googlePictureUrl: googleProfile.picture ?? null,
        encryptedRefreshToken,
        scopes: grantedScopes,
      },
      update: {
        googleUserId: googleProfile.id,
        googleEmail: googleProfile.email,
        googlePictureUrl: googleProfile.picture ?? null,
        encryptedRefreshToken,
        scopes: grantedScopes,
        connectedAt: new Date(),
      },
    })

    console.log(
      '[Google Drive] Connection saved for:',
      googleProfile.email
    )

    return dashboardRedirect(request, 'connected')
  } catch (error) {
    console.error(
      '[Google Drive callback] Unexpected error:',
      error
    )

    return dashboardRedirect(request, 'error')
  }
}
