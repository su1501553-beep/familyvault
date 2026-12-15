import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { generateToken } from '@/lib/auth'
import { notifyAdmins } from '@/lib/admin-notifications'
import { exchangeGoogleCode, getGoogleSignInConfig, readGoogleOAuthContext, type GoogleAuthFlow } from '@/lib/google/sign-in'

export const runtime = 'nodejs'

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const OAUTH_COOKIE_PATH = '/api/auth/google'

function hashChallengeToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function signInPath(portal: 'user' | 'admin') {
  return portal === 'admin' ? '/admin/signin' : '/signin'
}

function clearOAuthCookies(response: NextResponse) {
  for (const name of ['google_oauth_state', 'google_oauth_verifier', 'google_oauth_context']) {
    response.cookies.set(name, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: OAUTH_COOKIE_PATH,
      expires: new Date(0),
      maxAge: 0,
    })
  }
}

function redirectWithError(
  request: NextRequest,
  code: string,
  portal: 'user' | 'admin' = 'user',
  flow: GoogleAuthFlow = 'signin'
) {
  const destination = flow === 'link'
    ? '/dashboard/profile'
    : flow === 'signup' && portal === 'user' ? '/register' : signInPath(portal)
  const response = NextResponse.redirect(new URL(`${destination}?googleError=${encodeURIComponent(code)}`, request.url))
  clearOAuthCookies(response)
  return response
}

async function getInvitationError(token: string | undefined, email: string) {
  if (!token) return null
  const invitation = await prisma.familyInvitation.findUnique({
    where: { token },
    select: { email: true, status: true, expiresAt: true },
  })
  if (!invitation) return 'invitation_invalid'
  if (invitation.status !== 'PENDING') return 'invitation_not_pending'
  if (invitation.expiresAt <= new Date()) return 'invitation_expired'
  if (invitation.email.trim().toLowerCase() !== email) return 'invitation_email_mismatch'
  return null
}

export async function GET(request: NextRequest) {
  const providerError = request.nextUrl.searchParams.get('error')
  if (providerError) {
    const context = readGoogleOAuthContext(request.cookies.get('google_oauth_context')?.value)
    return redirectWithError(
      request,
      providerError === 'access_denied' ? 'cancelled' : 'callback_failed',
      context?.portal,
      context?.flow,
    )
  }

  const code = request.nextUrl.searchParams.get('code')
  const returnedState = request.nextUrl.searchParams.get('state')
  const cookieState = request.cookies.get('google_oauth_state')?.value
  const verifier = request.cookies.get('google_oauth_verifier')?.value
  const context = readGoogleOAuthContext(request.cookies.get('google_oauth_context')?.value)

  if (!code || !returnedState || !cookieState || returnedState !== cookieState || !context || context.state !== returnedState || !verifier) {
    return redirectWithError(request, 'callback_failed', context?.portal, context?.flow)
  }

  try {
    // The callback URI is fixed in configuration and must still be valid at exchange time.
    getGoogleSignInConfig()
    const identity = await exchangeGoogleCode(code, verifier)
    const invitationError = await getInvitationError(context.invitationToken, identity.email)
    if (invitationError) {
      return redirectWithError(request, invitationError, context.portal, context.flow)
    }
    const linkedAccount = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: 'google',
          providerAccountId: identity.googleId,
        },
      },
      include: { user: true },
    })

    if (context.flow === 'link') {
      const sessionToken = request.cookies.get('session_token')?.value
      const session = sessionToken
        ? await prisma.session.findUnique({ where: { sessionToken }, include: { user: true } })
        : null
      if (!session || session.expiresAt <= new Date() || !session.user.isActive || session.userId !== context.linkUserId) {
        return redirectWithError(request, 'auth_required', context.portal, context.flow)
      }

      const currentUser = session.user
      if (!currentUser.emailVerified) {
        return redirectWithError(request, 'existing_email_not_verified', context.portal, context.flow)
      }
      if (currentUser.email.trim().toLowerCase() !== identity.email) {
        return redirectWithError(request, 'link_email_mismatch', context.portal, context.flow)
      }
      if (linkedAccount && linkedAccount.userId !== currentUser.id) {
        return redirectWithError(request, 'google_account_linked_elsewhere', context.portal, context.flow)
      }

      if (!linkedAccount) {
        try {
          await prisma.account.create({
            data: {
              userId: currentUser.id,
              provider: 'google',
              providerAccountId: identity.googleId,
            },
          })
        } catch (error) {
          if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
            return redirectWithError(request, 'google_account_linked_elsewhere', context.portal, context.flow)
          }
          throw error
        }
      }

      const response = NextResponse.redirect(new URL('/dashboard/profile?googleLinked=success', request.url))
      clearOAuthCookies(response)
      return response
    }

    let user = linkedAccount?.user

    if (!user) {
      if (context.flow !== 'signup') {
        return redirectWithError(request, 'account_not_linked', context.portal, context.flow)
      }

      const existingEmail = await prisma.user.findUnique({
        where: { email: identity.email },
        select: { id: true },
      })
      if (existingEmail) {
        return redirectWithError(request, 'account_exists', context.portal, context.flow)
      }

      try {
        user = await prisma.$transaction(async tx => {
          const created = await tx.user.create({
            data: {
              name: identity.name,
              email: identity.email,
              emailVerified: new Date(),
              role: 'USER',
              isActive: true,
            },
          })
          await tx.account.create({
            data: {
              userId: created.id,
              provider: 'google',
              providerAccountId: identity.googleId,
            },
          })
          await tx.userSettings.create({ data: { userId: created.id } })
          await tx.notification.create({
            data: {
              userId: created.id,
              type: 'REGISTRATION',
              title: 'Welcome to FamilyVault!',
              message: 'Your Google account has been verified and is ready to use.',
            },
          })
          return created
        })

        try {
          await notifyAdmins({
            type: 'REGISTRATION',
            title: 'New user registered',
            message: `${identity.name} (${identity.email}) registered with Google.`,
            link: '/admin/users',
          })
        } catch (notificationError) {
          console.error('[google-signin-admin-notification]', notificationError)
        }
      } catch (error) {
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
          return redirectWithError(request, 'account_exists', context.portal, context.flow)
        }
        throw error
      }
    }

    if (!user.isActive) return redirectWithError(request, 'inactive_account', context.portal, context.flow)

    const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
    if (context.portal === 'admin' && !isAdmin) return redirectWithError(request, 'admin_account_required', context.portal, context.flow)
    if (context.portal === 'user' && isAdmin) return redirectWithError(request, 'use_admin_signin', context.portal, context.flow)

    if (user.twoFactorEnabled) {
      const challengeToken = generateToken(64)
      await prisma.twoFactorLoginChallenge.create({
        data: {
          userId: user.id,
          tokenHash: hashChallengeToken(challengeToken),
          portal: isAdmin ? 'ADMIN' : 'USER',
          remember: false,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      })

      const twoFactorParams = new URLSearchParams({ google: 'two-factor' })
      if (context.invitationToken) twoFactorParams.set('invitationToken', context.invitationToken)
      const response = NextResponse.redirect(new URL(`${signInPath(context.portal)}?${twoFactorParams.toString()}`, request.url))
      clearOAuthCookies(response)
      response.cookies.set('google_2fa_challenge', challengeToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/auth/google/challenge',
        maxAge: 5 * 60,
      })
      return response
    }

    const sessionToken = generateToken(64)
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS)
    const previousToken = request.cookies.get('session_token')?.value
    await prisma.$transaction(async tx => {
      if (previousToken) await tx.session.deleteMany({ where: { sessionToken: previousToken } })
      await tx.session.create({
        data: {
          userId: user.id,
          sessionToken,
          expiresAt,
          userAgent: request.headers.get('user-agent') ?? undefined,
        },
      })
      await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    })

    const destination = context.invitationToken
      ? `/family/accept-invitation?token=${encodeURIComponent(context.invitationToken)}`
      : context.portal === 'admin'
        ? '/admin'
        : '/dashboard'
    const response = NextResponse.redirect(new URL(destination, request.url))
    clearOAuthCookies(response)
    response.cookies.set('session_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    })
    return response
  } catch (error) {
    console.error('[google-auth-callback]', error instanceof Error ? error.name : 'unknown error')
    const code = error instanceof Error && error.message === 'GOOGLE_EMAIL_NOT_VERIFIED'
      ? 'email_not_verified'
      : 'callback_failed'
    return redirectWithError(request, code, context.portal, context.flow)
  }
}
