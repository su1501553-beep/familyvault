
import { loadEnvConfig } from '@next/env'

loadEnvConfig(process.cwd())

import {
  encryptGoogleToken,
  decryptGoogleToken,
} from '../src/lib/google/encryption'

const original = 'familyvault-test-token-123'

const encrypted = encryptGoogleToken(original)
const decrypted = decryptGoogleToken(encrypted)

if (original !== decrypted) {
  throw new Error('Encryption test failed')
}

console.log('Google token encryption test passed!')
console.log('Encryption and decryption are working correctly.')
