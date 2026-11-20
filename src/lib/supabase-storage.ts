
import 'server-only'

import { randomUUID } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase-admin'

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET

function getBucket(): string {
  if (!BUCKET) {
    throw new Error(
      'SUPABASE_STORAGE_BUCKET is not configured'
    )
  }

  return BUCKET
}

// Generate a unique and safe storage key.
export function generateStorageKey(
  userId: string,
  originalName: string
): string {
  if (!userId || !originalName) {
    throw new Error('Invalid storage key parameters')
  }

  const extension =
    originalName.match(/\.[a-zA-Z0-9]{1,10}$/)?.[0] ?? ''

  const safeUserId = encodeURIComponent(userId)

  return `${safeUserId}/${randomUUID()}${extension.toLowerCase()}`
}

// Validate storage key.
function validateStorageKey(key: string): void {
  if (
    !key ||
    key.startsWith('/') ||
    key.includes('..') ||
    key.includes('\\') ||
    key.includes('\0')
  ) {
    throw new Error('Invalid Supabase storage key')
  }
}

// Permanently delete a Supabase object.
// Permanently delete a Supabase object.
export async function deleteSupabaseObject(
  key: string
): Promise<void> {
  validateStorageKey(key)

  const bucket = getBucket()

  const { error } = await supabaseAdmin.storage
    .from(bucket)
    .remove([key])

  if (error) {
    throw new Error(
      `Supabase deletion failed: ${error.message}`
    )
  }
}