
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
  timingSafeEqual,
} from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16

function getEncryptionKey(): Buffer {
  const secret = process.env.TWO_FACTOR_ENCRYPTION_KEY

  if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
    throw new Error(
      'TWO_FACTOR_ENCRYPTION_KEY must be a 64-character hexadecimal key.'
    )
  }

  return Buffer.from(secret, 'hex')
}

/**
 * Encrypt an authenticator secret using AES-256-GCM.
 * The returned value contains the IV, authentication tag and ciphertext.
 */
export function encryptTwoFactorSecret(secret: string): string {
  const iv = randomBytes(IV_LENGTH)

  const cipher = createCipheriv(
    ALGORITHM,
    getEncryptionKey(),
    iv
  )

  const encrypted = Buffer.concat([
    cipher.update(secret, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  return [
    'v1',
    iv.toString('hex'),
    authTag.toString('hex'),
    encrypted.toString('hex'),
  ].join(':')
}

/**
 * Decrypt an authenticator secret.
 */
export function decryptTwoFactorSecret(
  encryptedValue: string
): string {
  const parts = encryptedValue.split(':')

  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Invalid encrypted two-factor secret.')
  }

  const [, ivHex, authTagHex, encryptedHex] = parts

  if (
    !/^[a-fA-F0-9]{24}$/.test(ivHex) ||
    !/^[a-fA-F0-9]{32}$/.test(authTagHex) ||
    !/^[a-fA-F0-9]+$/.test(encryptedHex) ||
    encryptedHex.length === 0 ||
    encryptedHex.length % 2 !== 0
  ) {
    throw new Error('Invalid encrypted two-factor secret.')
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex')
  )

  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'))

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final(),
  ])

  return decrypted.toString('utf8')
}

/**
 * Hash recovery codes before storing them in the database.
 */
export function hashRecoveryCode(code: string): string {
  const normalized = code
    .replace(/[\s-]/g, '')
    .toUpperCase()

  return createHash('sha256')
    .update(normalized, 'utf8')
    .digest('hex')
}

/**
 * Compare recovery-code hashes without ordinary string comparison.
 */
export function verifyRecoveryCodeHash(
  suppliedCode: string,
  storedHash: string
): boolean {
  const suppliedHash = hashRecoveryCode(suppliedCode)

  if (
    !/^[a-fA-F0-9]{64}$/.test(storedHash)
  ) {
    return false
  }

  const suppliedBuffer = Buffer.from(suppliedHash, 'hex')
  const storedBuffer = Buffer.from(storedHash, 'hex')

  return timingSafeEqual(suppliedBuffer, storedBuffer)
}

/**
 * Generate one cryptographically random recovery code.
 */
export function generateRecoveryCode(): string {
  const bytes = randomBytes(10)
  const hex = bytes.toString('hex').toUpperCase()

  return `${hex.slice(0, 5)}-${hex.slice(5, 10)}-${hex.slice(10, 15)}-${hex.slice(15, 20)}`
}
