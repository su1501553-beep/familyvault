
import 'server-only'

import { google } from 'googleapis'

export const GOOGLE_DRIVE_SCOPE =
  'https://www.googleapis.com/auth/drive.file'

export const GOOGLE_SCOPES: string[] = [
  'openid',
  'email',
  'profile',
  GOOGLE_DRIVE_SCOPE,
]as const

export function getGoogleOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const redirectUri = process.env.GOOGLE_REDIRECT_URI

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('Missing Google OAuth configuration')
  }

  // Create a new client for each use.
  // Do not store user-specific credentials in a shared global client.
  return new google.auth.OAuth2(
    clientId,
    clientSecret,
    redirectUri
  )
}
