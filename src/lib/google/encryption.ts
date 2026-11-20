
import 'server-only'

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16
const KEY_LENGTH = 32
const VERSION = 'v1'

function decodeBase64Url(value: string): Buffer {
  const decoded = Buffer.from(value, 'base64url')

  if (decoded.toString('base64url') !== value) {
    throw new Error('Invalid base64url encoding')
  }

  return decoded
}

function getEncryptionKey(): Buffer {
  const encodedKey = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY

  if (!encodedKey) {
    throw new Error(
      'Missing GOOGLE_TOKEN_ENCRYPTION_KEY environment variable'
    )
  }

  const key = Buffer.from(encodedKey, 'base64')

  if (
    key.length !== KEY_LENGTH ||
    key.toString('base64') !== encodedKey
  ) {
    throw new Error(
      'GOOGLE_TOKEN_ENCRYPTION_KEY must be a valid base64-encoded 32-byte key'
    )
  }

  return key
}

export function encryptGoogleToken(value: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Google token must be a non-empty string')
  }

  const iv = randomBytes(IV_LENGTH)

  const cipher = createCipheriv(
    ALGORITHM,
    getEncryptionKey(),
    iv
  )

  const encrypted = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  return [
    VERSION,
    iv.toString('base64url'),
    authTag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.')
}

export function decryptGoogleToken(value: string): string {
  if (typeof value !== 'string' || !value) {
    throw new Error(
      'Encrypted Google token must be a non-empty string'
    )
  }

  const parts = value.split('.')

  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error('Invalid encrypted Google token format')
  }

  const [, ivEncoded, tagEncoded, encryptedEncoded] = parts

  if (
    !ivEncoded ||
    !tagEncoded ||
    encryptedEncoded === undefined
  ) {
    throw new Error('Incomplete encrypted Google token data')
  }

  let iv: Buffer
  let authTag: Buffer
  let encrypted: Buffer

  try {
    iv = decodeBase64Url(ivEncoded)
    authTag = decodeBase64Url(tagEncoded)
    encrypted = decodeBase64Url(encryptedEncoded)
  } catch {
    throw new Error('Invalid encrypted Google token encoding')
  }

  if (
    iv.length !== IV_LENGTH ||
    authTag.length !== AUTH_TAG_LENGTH
  ) {
    throw new Error('Invalid encrypted Google token data')
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    getEncryptionKey(),
    iv
  )

  decipher.setAuthTag(authTag)

  try {
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ])

    return decrypted.toString('utf8')
  } catch {
    throw new Error(
      'Unable to decrypt Google token. Check the encryption key or stored token integrity.'
    )
  }
}
