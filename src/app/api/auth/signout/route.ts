import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const token = req.cookies.get('session_token')?.value
  if (token) {
    await prisma.session.deleteMany({ where: { sessionToken: token } })
  }
  const res = NextResponse.json({ success: true })
  res.cookies.set('session_token', '', { httpOnly: true, expires: new Date(0), path: '/' })
  return res
}
