import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'

const schema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(3).max(200),
  category: z.string().min(1),
  message: z.string().min(20).max(5000),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = schema.safeParse(body)
    if (!data.success) return NextResponse.json({ error: 'Invalid input', details: data.error.flatten() }, { status: 400 })

    const session = await getSession()

    await prisma.contactInquiry.create({
      data: { ...data.data, userId: session?.user?.id ?? null },
    })

    return NextResponse.json({ success: true, message: 'Your message has been submitted successfully.' }, { status: 201 })
  } catch (err) {
    console.error('[contact]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = Math.max(1, Number(searchParams.get('page') ?? 1))
    const limit = 20
    const skip = (page - 1) * limit

    const [inquiries, total] = await Promise.all([
      prisma.contactInquiry.findMany({ orderBy: { createdAt: 'desc' }, skip, take: limit }),
      prisma.contactInquiry.count(),
    ])
    return NextResponse.json({ inquiries, total, page })
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
