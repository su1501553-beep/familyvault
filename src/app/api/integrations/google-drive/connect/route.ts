
import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'

import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import {
  getGoogleOAuthClient,
  GOOGLE_SCOPES,
} from '@/lib/google/oauth'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  try {
    // 1. Require an authenticated FamilyVault user
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.redirect(
        new URL('/signin', request.url)
      )
    }

    // 2. Check whether the user already has a Google connection
    const existingConnection =
      await prisma.googleDriveConnection.findUnique({
        where: {
          userId: user.id,
        },
        select: {
          id: true,
        },
      })

    // 3. Generate a secure random OAuth state
    const state = randomBytes(32).toString('hex')
    const stateCookieValue = `${state}.${user.id}`

    // 4. Create the Google OAuth client
    const oauth2Client = getGoogleOAuthClient()

    // 5. Generate Google's authorization URL
    const authorizationUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: GOOGLE_SCOPES,
      state,
      include_granted_scopes: true,

      // Request consent to obtain a refresh token.
      // Allow the user to select their Google account when reconnecting.
      prompt: existingConnection
        ? 'consent select_account'
        : 'consent',
    })

    // 6. Redirect to Google
    const response = NextResponse.redirect(authorizationUrl)

    // 7. Save OAuth state in a secure, temporary cookie
    response.cookies.set(
      'google_oauth_state',
      stateCookieValue,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/integrations/google-drive',
        maxAge: 600,
      }
    )

    return response
  } catch (error) {
    console.error(
      '[Google Drive connect] Error:',
      error
    )

    return NextResponse.json(
      {
        error: 'Unable to start Google Drive authorization.',
      },
      {
        status: 500,
      }
    )
  }
}
