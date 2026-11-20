
import 'server-only'

import { supabaseAdmin } from '@/lib/supabase-admin'

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET

function getBucket() {
  if (!BUCKET) {
    throw new Error(
      'Missing SUPABASE_STORAGE_BUCKET configuration'
    )
  }

  return BUCKET
}

export async function deleteSupabaseObject(
  key: string
): Promise<void> {
  if (!key) {
    throw new Error('Storage key is required')
  }

  const { error } = await supabaseAdmin.storage
    .from(getBucket())
    .remove([key])

  if (error) {
    throw new Error(
      `Supabase storage deletion failed: ${error.message}`
    )
  }
}

export async function supabaseObjectExists(
  key: string
): Promise<boolean> {
  if (!key) {
    throw new Error('Storage key is required')
  }

  const parts = key.split('/')
  const filename = parts.pop()

  if (!filename) {
    throw new Error('Invalid Supabase storage key')
  }

  const folder = parts.join('/')

  const { data, error } = await supabaseAdmin.storage
    .from(getBucket())
    .list(folder, {
      search: filename,
      limit: 100,
    })

  if (error) {
    throw new Error(
      `Supabase storage lookup failed: ${error.message}`
    )
  }

  return (data ?? []).some(
    (object) => object.name === filename
  )
}
