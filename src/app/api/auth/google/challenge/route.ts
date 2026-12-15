import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const challengeToken = request.cookies.get('google_2fa_challenge')?.value
  const response = challengeToken
    ? NextResponse.json({ challengeToken })
    : NextResponse.json({ error: 'Google sign-in challenge is unavailable or expired.' }, { status: 401 })

  response.cookies.set('google_2fa_challenge', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth/google/challenge',
    expires: new Date(0),
    maxAge: 0,
  })
  return response
}
