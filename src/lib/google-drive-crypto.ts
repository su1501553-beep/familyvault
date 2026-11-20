
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12

function getEncryptionKey(): Buffer {
  const encodedKey = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY

  if (!encodedKey) {
    throw new Error('Missing GOOGLE_TOKEN_ENCRYPTION_KEY')
  }

  const key = Buffer.from(encodedKey, 'base64')

  if (key.length !== 32) {
    throw new Error(
      'GOOGLE_TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes'
    )
  }

  return key
}

export function encryptGoogleToken(token: string): string {
  if (!token) {
    throw new Error('Cannot encrypt an empty Google token')
  }

  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(
    ALGORITHM,
    getEncryptionKey(),
    iv
  )

  const encrypted = Buffer.concat([
    cipher.update(token, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  return [
    iv.toString('base64url'),
    authTag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.')
}

export function decryptGoogleToken(
  encryptedToken: string
): string {
  const parts = encryptedToken.split('.')

  if (parts.length !== 3) {
    throw new Error('Invalid encrypted Google token format')
  }

  const [ivEncoded, authTagEncoded, encryptedEncoded] = parts

  const iv = Buffer.from(ivEncoded, 'base64url')
  const authTag = Buffer.from(authTagEncoded, 'base64url')
  const encrypted = Buffer.from(encryptedEncoded, 'base64url')

  if (iv.length !== IV_LENGTH || authTag.length !== 16) {
    throw new Error('Invalid encrypted Google token data')
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    getEncryptionKey(),
    iv
  )

  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ])

  return decrypted.toString('utf8')
}
