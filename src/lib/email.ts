// FamilyVault — Transactional email
// Supports: Resend, Nodemailer/SMTP
// Configure via EMAIL_PROVIDER env variable

const FROM = process.env.EMAIL_FROM ?? 'FamilyVault <onboarding@resend.dev>'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://familyvault-psi.vercel.app'
function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]!)
}
async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.EMAIL_PROVIDER) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('EMAIL_PROVIDER must be configured in production.')
    }
    console.info(`[Email: local preview] To: ${to}\nSubject: ${subject}\n${html}`)
    return
  }

  if (process.env.EMAIL_PROVIDER === 'resend') {
    if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is required when EMAIL_PROVIDER=resend.')
const { Resend } = await import('resend')
const resend = new Resend(process.env.RESEND_API_KEY)

const { data, error } = await resend.emails.send({
  from: FROM,
  to,
  subject,
  html,
})

if (error) {
  console.error('[Resend email error]', error)
  throw new Error(`Resend failed: ${error.message}`)
}

if (!data) {
  throw new Error('Resend did not confirm the email request.')
}

console.info('[Resend] Email request accepted:', data.id)
return
  }

  if (process.env.EMAIL_PROVIDER === 'smtp') {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error('SMTP_HOST, SMTP_USER, and SMTP_PASS are required when EMAIL_PROVIDER=smtp.')
    }
    const nodemailer = await import('nodemailer')
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
    await transporter.sendMail({ from: FROM, to, subject, html })
    return
  }

  throw new Error(`Unsupported EMAIL_PROVIDER: ${process.env.EMAIL_PROVIDER}`)
}

export async function sendVerificationEmail(email: string, name: string, token: string) {
  const link = `${APP_URL}/verify-email?token=${token}`
  await sendEmail(email, 'Verify your FamilyVault account', `
    <h2>Welcome to FamilyVault, ${escapeHtml(name)}!</h2>
    <p>Please verify your email address to activate your account.</p>
    <a href="${link}" style="background:#2563eb;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;margin:16px 0;">Verify Email</a>
    <p>This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>
    <p>— The FamilyVault Team</p>
  `)
}

export async function sendPasswordResetEmail(email: string, name: string, token: string) {
  const link = `${APP_URL}/reset-password?token=${token}`
  await sendEmail(email, 'Reset your FamilyVault password', `
    <h2>Password Reset Request</h2>
    <p>Hi ${escapeHtml(name)}, we received a request to reset your FamilyVault password.</p>
    <a href="${link}" style="background:#2563eb;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;margin:16px 0;">Reset Password</a>
    <p>This link expires in 1 hour and can only be used once. If you didn't request this, you can safely ignore it.</p>
    <p>— The FamilyVault Team</p>
  `)
}

export async function sendPasswordChangedEmail(email: string, name: string) {
  await sendEmail(email, 'Your FamilyVault password was changed', `
    <h2>Password Changed</h2>
    <p>Hi ${escapeHtml(name)}, your FamilyVault password was recently changed.</p>
    <p>If you made this change, no action is needed.</p>
    <p>If you did not change your password, please contact us immediately at <a href="mailto:mgewado@gmail.com">mgewado@gmail.com</a>.</p>
    <p>— The FamilyVault Team</p>
  `)
}

export async function sendFamilyInvitationEmail(email: string, inviterName: string, familyName: string, token: string) {
  const link = `${APP_URL}/family/accept-invitation?token=${token}`
  await sendEmail(email, `${inviterName} invited you to join ${familyName} on FamilyVault`, `
    <h2>You've been invited!</h2>
    <p>${escapeHtml(inviterName)} has invited you to join their family group "<strong>${escapeHtml(familyName)}</strong>" on FamilyVault.</p>
    <a href="${link}" style="background:#2563eb;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;margin:16px 0;">Accept Invitation</a>
    <p>This invitation expires in 7 days.</p>
    <p>— The FamilyVault Team</p>
  `)
}
