
import { NotificationType, Role } from '@prisma/client'

import { prisma } from '@/lib/db'

interface AdminNotificationInput {
  type: NotificationType
  title: string
  message: string
  link?: string
}

export async function notifyAdmins({
  type,
  title,
  message,
  link,
}: AdminNotificationInput): Promise<void> {
  try {
    const admins = await prisma.user.findMany({
      where: {
        role: {
          in: [Role.ADMIN, Role.SUPER_ADMIN],
        },
        isActive: true,
      },
      select: {
        id: true,
      },
    })

    if (admins.length === 0) {
      return
    }

    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        type,
        title,
        message,
        link: link ?? null,
      })),
    })
  } catch (error) {
    console.error('[notify-admins]', error)
    throw error
  }
}
