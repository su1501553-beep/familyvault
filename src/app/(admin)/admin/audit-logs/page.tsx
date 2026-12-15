
import { prisma } from '@/lib/db'
import AuditLogsTable from './AuditLogsTable'
import { ClipboardList, Activity } from 'lucide-react'
import TranslatedText from '@/components/providers/TranslatedText'
export const dynamic = 'force-dynamic'

export default async function AuditLogsPage() {
 
  let logs: {
    id: string
    userId: string | null
    action: string
    entity: string
    entityId: string | null
    metadata: unknown
    ipAddress: string | null
    createdAt: string
    user: {
      name: string
      email: string
    } | null
  }[] = []

  let errorMessage: string | null = null

  try {
    const records = await prisma.auditLog.findMany({
      take: 200,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    })

    logs = records.map((record) => ({
      id: record.id,
      userId: record.userId,
      action: record.action,
      entity: record.entity,
      entityId: record.entityId,
      metadata: record.metadata,
      ipAddress: record.ipAddress,
      createdAt: record.createdAt.toISOString(),
      user: record.user
        ? {
            name: record.user.name,
            email: record.user.email,
          }
        : null,
    }))
  } catch (error) {
    console.error('Failed to load audit logs:', error)
    errorMessage = 'Unable to load audit logs. Please check the database connection.'
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <ClipboardList className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
               <TranslatedText text="Audit Logs" />
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                <TranslatedText text="Monitor and review administrative and user activities." />
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <Activity className="h-4 w-4 text-green-600" />
          <span className="text-slate-600 dark:text-slate-300">
            <TranslatedText text="Latest" /> {logs.length} <TranslatedText text="records" />
          </span>
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <TranslatedText text={errorMessage} />
        </div>
      ) : (
        <AuditLogsTable logs={logs} />
      )}
    </div>
  )
}
