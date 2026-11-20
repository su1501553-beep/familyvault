
import {
  generateSecret,
  generateURI,
  verify,
} from 'otplib'

import QRCode from 'qrcode'

const APP_ISSUER = 'FamilyVault'

/**
 * Generate a new authenticator secret and QR code.
 * The secret must be encrypted before saving it to the database.
 */
export async function createTwoFactorSetup(email: string): Promise<{
  secret: string
  qrCodeDataUrl: string
}> {
  const secret = generateSecret()

  const uri = generateURI({
    issuer: APP_ISSUER,
    label: email,
    secret,
    digits: 6,
    period: 30,
  })

  const qrCodeDataUrl = await QRCode.toDataURL(uri, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 256,
  })

  return {
    secret,
    qrCodeDataUrl,
  }
}

/**
 * Verify a six-digit authenticator code.
 */
export async function verifyTwoFactorCode(
  secret: string,
  suppliedCode: string
): Promise<boolean> {
  const token = suppliedCode.replace(/\s/g, '')

  if (!/^\d{6}$/.test(token)) {
    return false
  }

  const result = await verify({
    secret,
    token,
  })

  return result.valid
}
