import 'server-only'

import { createClient } from '@supabase/supabase-js'

export type SupabaseStorageHealth = {
  status: 'healthy' | 'error' | 'not-configured'
  message: string
  responseTime?: number
}

export async function checkSupabaseStorage(): Promise<SupabaseStorageHealth> {
  const start = Date.now()
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return {
      status: 'not-configured',
      message: 'Supabase URL or server-side service key is not configured.',
    }
  }

  try {
    const parsedUrl = new URL(supabaseUrl)
    if (!['https:', 'http:'].includes(parsedUrl.protocol)) {
      return { status: 'error', message: 'Supabase URL must use HTTP or HTTPS.', responseTime: Date.now() - start }
    }

    const client = createClient(parsedUrl.origin, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) }) },
    })
    const { error } = await client.storage.listBuckets()

    if (error) {
      const statusCode = (error as { statusCode?: string }).statusCode
      const message = statusCode === '401' || statusCode === '403'
        ? 'Storage API rejected the configured server credentials. Check the service role key.'
        : 'Storage API request failed. Check the Supabase URL and storage service.'
      return { status: 'error', message, responseTime: Date.now() - start }
    }

    return {
      status: 'healthy',
      message: 'Storage API connection successful.',
      responseTime: Date.now() - start,
    }
  } catch (error) {
    const cause = error instanceof Error ? (error as Error & { cause?: { code?: string } }).cause : undefined
    const message = cause?.code === 'ENOTFOUND' || cause?.code === 'EAI_AGAIN'
      ? 'Supabase host could not be resolved. Check the configured URL and DNS connectivity.'
      : cause?.code === 'CERT_HAS_EXPIRED' || cause?.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'
        ? 'TLS verification failed while connecting to Supabase Storage.'
        : error instanceof Error && (error.name === 'TimeoutError' || cause?.code === 'ETIMEDOUT')
          ? 'Supabase Storage did not respond before the 8 second timeout.'
          : 'Unable to reach Supabase Storage. Check the configured URL and network connectivity.'
    return { status: 'error', message, responseTime: Date.now() - start }
  }
}
