import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createGoogleOAuthRequest, type GoogleAuthFlow, type GoogleAuthPortal } from '@/lib/google/sign-in'

export const runtime = 'nodejs'

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/auth/google',
  maxAge: 10 * 60,
}

export async function GET(request: NextRequest) {
  const flowValue = request.nextUrl.searchParams.get('flow')
  const portalValue = request.nextUrl.searchParams.get('portal')
  const invitationToken = request.nextUrl.searchParams.get('invitationToken') || undefined
  const flow: GoogleAuthFlow = flowValue === 'signup' || flowValue === 'link' ? flowValue : 'signin'
  let portal: GoogleAuthPortal = portalValue === 'admin' ? 'admin' : 'user'
  let linkUserId: string | undefined
  let destination = portal === 'admin' ? '/admin/signin' : flow === 'signup' ? '/register' : '/signin'

  if (
    (flowValue !== null && flowValue !== 'signup' && flowValue !== 'signin' && flowValue !== 'link') ||
    (portalValue !== null && portalValue !== 'user' && portalValue !== 'admin') ||
    (flow === 'signup' && portal === 'admin') ||
    (invitationToken && invitationToken.length > 500)
  ) {
    return NextResponse.redirect(new URL(`${destination}?googleError=callback_failed`, request.url))
  }

  if (flow === 'link') {
    const currentUser = await getCurrentUser()
    if (!currentUser) {
      return NextResponse.redirect(new URL('/signin?googleError=auth_required', request.url))
    }
    linkUserId = currentUser.id
    const currentUserIsAdmin = currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN'
    portal = currentUserIsAdmin ? 'admin' : 'user'
    destination = '/dashboard/profile'
  }

  try {
    const { authorizationUrl, state, verifier, signedContext } = createGoogleOAuthRequest({
      flow,
      portal,
      ...(linkUserId ? { linkUserId } : {}),
      ...(invitationToken ? { invitationToken } : {}),
    })
    const response = NextResponse.redirect(authorizationUrl)
    response.cookies.set('google_oauth_state', state, cookieOptions)
    response.cookies.set('google_oauth_verifier', verifier, cookieOptions)
    response.cookies.set('google_oauth_context', signedContext, cookieOptions)
    return response
  } catch (error) {
    const code = error instanceof Error && error.message === 'GOOGLE_AUTH_NOT_CONFIGURED'
      ? 'not_configured'
      : 'callback_failed'
    return NextResponse.redirect(new URL(`${destination}?googleError=${code}`, request.url))
  }
}
