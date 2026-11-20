
import { prisma } from '@/lib/db'
import {
  Activity,
  Database,
  HardDrive,
  Server,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Clock,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

type HealthStatus = 'healthy' | 'error' | 'not-configured'

interface HealthCheck {
  name: string
  description: string
  status: HealthStatus
  message: string
  responseTime?: number
}

async function checkDatabase(): Promise<HealthCheck> {
  const start = Date.now()

  try {
    await prisma.$queryRaw`SELECT 1`

    return {
      name: 'Database',
      description: 'Neon PostgreSQL database connection',
      status: 'healthy',
      message: 'Database connection successful.',
      responseTime: Date.now() - start,
    }
  } catch (error) {
    console.error('Database health check failed:', error)

    return {
      name: 'Database',
      description: 'Neon PostgreSQL database connection',
      status: 'error',
      message: 'Unable to connect to the database.',
      responseTime: Date.now() - start,
    }
  }
}

async function checkStorage(): Promise<HealthCheck> {
  const start = Date.now()

  const supabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY

  if (!supabaseUrl || !serviceKey) {
    return {
      name: 'Supabase Storage',
      description: 'File and image storage service',
      status: 'not-configured',
      message: 'Supabase URL or server-side service key is not configured.',
    }
  }

  try {
    const response = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/storage/v1/bucket`,
      {
        method: 'GET',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      }
    )

    if (!response.ok) {
      return {
        name: 'Supabase Storage',
        description: 'File and image storage service',
        status: 'error',
        message: `Storage API returned HTTP ${response.status}.`,
        responseTime: Date.now() - start,
      }
    }

    return {
      name: 'Supabase Storage',
      description: 'File and image storage service',
      status: 'healthy',
      message: 'Storage API connection successful.',
      responseTime: Date.now() - start,
    }
  } catch (error) {
    console.error('Storage health check failed:', error)

    return {
      name: 'Supabase Storage',
      description: 'File and image storage service',
      status: 'error',
      message: 'Unable to reach the Supabase Storage API.',
      responseTime: Date.now() - start,
    }
  }
}

function StatusIcon({ status }: { status: HealthStatus }) {
  if (status === 'healthy') {
    return <CheckCircle2 className="h-6 w-6 text-green-600" />
  }

  if (status === 'not-configured') {
    return <AlertTriangle className="h-6 w-6 text-amber-500" />
  }

  return <XCircle className="h-6 w-6 text-red-600" />
}

function StatusLabel({ status }: { status: HealthStatus }) {
  const styles = {
    healthy:
      'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
    error:
      'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
    'not-configured':
      'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  }

  const labels = {
    healthy: 'Operational',
    error: 'Error',
    'not-configured': 'Not configured',
  }

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  )
}

function HealthCard({ check }: { check: HealthCheck }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
            {check.name === 'Database' ? (
              <Database className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <HardDrive className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            )}
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              {check.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {check.description}
            </p>
          </div>
        </div>

        <StatusIcon status={check.status} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <StatusLabel status={check.status} />

        {check.responseTime !== undefined && (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {check.responseTime} ms
          </span>
        )}
      </div>

      <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
        {check.message}
      </p>
    </div>
  )
}

export default async function SystemHealthPage() {
  const checkedAt = new Date()

  const [database, storage] = await Promise.all([
    checkDatabase(),
    checkStorage(),
  ])

  const checks = [database, storage]

  const healthyCount = checks.filter(
    (check) => check.status === 'healthy'
  ).length

  const errorCount = checks.filter(
    (check) => check.status === 'error'
  ).length

  const overallStatus: HealthStatus =
    errorCount > 0
      ? 'error'
      : checks.some((check) => check.status === 'not-configured')
        ? 'not-configured'
        : 'healthy'

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <Activity className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              System Health
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Monitor FamilyVault application services.
            </p>
          </div>
        </div>

        <a
          href="/admin/system-health"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh checks
        </a>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Overall system status
            </p>

            <div className="mt-2 flex items-center gap-3">
              <StatusIcon status={overallStatus} />
              <span className="text-xl font-bold text-slate-900 dark:text-white">
                {overallStatus === 'healthy'
                  ? 'All checked services operational'
                  : overallStatus === 'error'
                    ? 'Service issues detected'
                    : 'Configuration needs attention'}
              </span>
            </div>
          </div>

          <StatusLabel status={overallStatus} />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3 dark:border-slate-800">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Services checked
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {checks.length}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Operational
            </p>
            <p className="mt-1 text-2xl font-bold text-green-600">
              {healthyCount}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Errors
            </p>
            <p className="mt-1 text-2xl font-bold text-red-600">
              {errorCount}
            </p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
          Service Diagnostics
        </h2>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <HealthCard check={database} />
          <HealthCard check={storage} />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-slate-500" />
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Application Information
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Application
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
              FamilyVault
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Environment
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
              {process.env.NODE_ENV}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Framework
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
              Next.js
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Last checked
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-slate-400" />
              {checkedAt.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        These diagnostics check database connectivity and Supabase Storage API
        availability. They do not measure CPU, memory, disk usage, or uptime.
      </p>
    </div>
  )
}
