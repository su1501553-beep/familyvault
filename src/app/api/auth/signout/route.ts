
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const token = req.cookies.get('session_token')?.value

  try {
    if (token) {
      await prisma.session.deleteMany({
        where: { sessionToken: token },
      })
    }

    const response = NextResponse.json({
      success: true,
    })

    response.cookies.set('session_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(0),
      maxAge: 0,
    })

    return response
  } catch (error) {
    console.error('[signout] Error:', error)

    // Clear the browser cookie even if deleting the DB session fails.
    const response = NextResponse.json(
      { error: 'Unable to complete sign out.' },
      { status: 500 }
    )

    response.cookies.set('session_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(0),
      maxAge: 0,
    })

    return response
  }
}
