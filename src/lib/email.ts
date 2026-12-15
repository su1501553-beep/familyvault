
import 'server-only'

// FamilyVault — Transactional Email Service
// Providers: Gmail SMTP / Nodemailer and Resend
// Configuration: EMAIL_PROVIDER environment variable

function getAppUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim()

  if (!configuredUrl) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('NEXT_PUBLIC_APP_URL must be configured in production.')
    }

    return 'http://localhost:3000'
  }

  let url: URL

  try {
    url = new URL(configuredUrl)
  } catch {
    throw new Error('NEXT_PUBLIC_APP_URL is not a valid URL.')
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('NEXT_PUBLIC_APP_URL must use HTTP or HTTPS.')
  }

  if (
    process.env.NODE_ENV === 'production' &&
    ['localhost', '127.0.0.1', '::1'].includes(url.hostname)
  ) {
    throw new Error('Production email links cannot use localhost.')
  }

  return url.origin
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]!)
}

function createEmailButton(label: string, link: string): string {
  return `
    <a
      href="${escapeHtml(link)}"
      style="
        background-color:#2563eb;
        color:#ffffff;
        padding:12px 24px;
        border-radius:8px;
        text-decoration:none;
        display:inline-block;
        margin:16px 0;
        font-weight:600;
      "
    >
      ${escapeHtml(label)}
    </a>
  `
}

async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<void> {
  const recipient = to.trim()
  const provider = process.env.EMAIL_PROVIDER?.trim().toLowerCase()

  if (!recipient) {
    throw new Error('Email recipient is required.')
  }

  if (!provider) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('EMAIL_PROVIDER must be configured in production.')
    }

    console.info(`[Email local preview] To: ${recipient}`)
    console.info(`[Email local preview] Subject: ${subject}`)
    console.info(html)
    return
  }

  // Resend provider
  if (provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY?.trim()

    if (!apiKey) {
      throw new Error('RESEND_API_KEY is required when using Resend.')
    }

    const from =
      process.env.EMAIL_FROM?.trim() || 'FamilyVault <onboarding@resend.dev>'

    const { Resend } = await import('resend')
    const resend = new Resend(apiKey)

    const { data, error } = await resend.emails.send({
      from,
      to: recipient,
      subject,
      html,
    })

    if (error) {
      console.error('[Resend email error]', {
        name: error.name,
        message: error.message,
      })

      throw new Error(`Resend failed: ${error.message}`)
    }

    if (!data?.id) {
      throw new Error('Resend did not confirm the email request.')
    }

    console.info('[Resend] Email accepted:', data.id)
    return
  }

  // Gmail SMTP / Nodemailer provider
  if (provider === 'smtp') {
    const host = process.env.SMTP_HOST?.trim()
    const port = Number(process.env.SMTP_PORT || 465)
    const user = process.env.SMTP_USER?.trim()
    const pass = process.env.SMTP_PASS?.replace(/\s+/g, '')

    if (!host || !user || !pass) {
      throw new Error(
        'SMTP_HOST, SMTP_USER, and SMTP_PASS must be configured.'
      )
    }

    if (![465, 587].includes(port)) {
      throw new Error('SMTP_PORT must be 465 or 587.')
    }

    if (!Number.isInteger(port)) {
      throw new Error('SMTP_PORT must be a valid integer.')
    }

    const nodemailer = await import('nodemailer')

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
      tls: {
        servername: host,
      },
      connectionTimeout: 30000,
      greetingTimeout: 30000,
      socketTimeout: 60000,
    })

    const from =
      process.env.EMAIL_FROM?.trim() || `FamilyVault <${user}>`

    try {
      console.info('[SMTP] Verifying SMTP connection...', {
        host,
        port,
        secure: port === 465,
      })

      await transporter.verify()

      console.info('[SMTP] SMTP connection verified.')

      const info = await transporter.sendMail({
        from,
        to: recipient,
        subject,
        html,
      })

      console.info('[SMTP] Email accepted:', {
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected,
      })

      if (!info.accepted || info.accepted.length === 0) {
        throw new Error('SMTP server did not accept the recipient.')
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown SMTP error'

      const code =
        typeof error === 'object' &&
        error !== null &&
        'code' in error
          ? String(error.code)
          : undefined

      console.error('[SMTP email error]', {
        message,
        code,
        host,
        port,
      })

      throw error
    } finally {
      transporter.close()
    }

    return
  }

  throw new Error(`Unsupported EMAIL_PROVIDER: ${provider}`)
}

// Email verification
export async function sendVerificationEmail(
  email: string,
  name: string,
  token: string
): Promise<void> {
  const link = new URL('/verify-email', getAppUrl())
  link.searchParams.set('token', token)
  link.searchParams.set('email', email)

  await sendEmail(
    email,
    'Verify your FamilyVault account',
    `
      <h2>Welcome to FamilyVault, ${escapeHtml(name)}!</h2>
      <p>Please verify your email address to activate your account.</p>
      ${createEmailButton('Verify Email', link.toString())}
      <p>This link expires in 24 hours.</p>
      <p>If you didn't create an account, you can ignore this email.</p>
      <p>— The FamilyVault Team</p>
    `
  )
}

// Password reset
export async function sendPasswordResetEmail(
  email: string,
  name: string,
  token: string
): Promise<void> {
  const link = new URL('/reset-password', getAppUrl())
  link.searchParams.set('token', token)

  await sendEmail(
    email,
    'Reset your FamilyVault password',
    `
      <h2>Password Reset Request</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>We received a request to reset your FamilyVault password.</p>
      ${createEmailButton('Reset Password', link.toString())}
      <p>This link expires in 1 hour and can only be used once.</p>
      <p>If you didn't request this, you can safely ignore this email.</p>
      <p>— The FamilyVault Team</p>
    `
  )
}

// Password changed notification
export async function sendPasswordChangedEmail(
  email: string,
  name: string
): Promise<void> {
  await sendEmail(
    email,
    'Your FamilyVault password was changed',
    `
      <h2>Password Changed</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>Your FamilyVault password was recently changed.</p>
      <p>If you made this change, no action is needed.</p>
      <p>
        If you did not change your password, please contact us at
        <a href="mailto:mgewado@gmail.com">mgewado@gmail.com</a>.
      </p>
      <p>— The FamilyVault Team</p>
    `
  )
}

// Family invitation
export async function sendFamilyInvitationEmail(
  email: string,
  inviterName: string,
  familyName: string,
  token: string
): Promise<void> {
  const link = new URL('/family/accept-invitation', getAppUrl())
  link.searchParams.set('token', token)

  await sendEmail(
    email,
    `${inviterName} invited you to join ${familyName} on FamilyVault`,
    `
      <h2>You've been invited!</h2>

      <p>
        ${escapeHtml(inviterName)} has invited you to join
        <strong>${escapeHtml(familyName)}</strong>
        on FamilyVault.
      </p>

      ${createEmailButton('Accept Invitation', link.toString())}

      <p>This invitation expires in 7 days.</p>

      <p>If you weren't expecting this invitation, you can ignore this email.</p>

      <p>— The FamilyVault Team</p>
    `
  )
}

// Support reply
export async function sendSupportReplyEmail(
  email: string,
  name: string,
  subject: string,
  reply: string
): Promise<void> {
  await sendEmail(
    email,
    `Reply to your FamilyVault inquiry: ${subject}`,
    `
      <h2>Support Team Reply</h2>

      <p>Hi ${escapeHtml(name)},</p>

      <p>Our support team has replied to your inquiry:</p>

      <p><strong>${escapeHtml(subject)}</strong></p>

      <div style="
        padding:16px;
        background:#f1f5f9;
        border-radius:8px;
        margin:16px 0;
        color:#1e293b;
      ">
        ${escapeHtml(reply).replace(/\r\n|\r|\n/g, '<br>')}
      </div>

      <p>If you need further assistance, please contact our support team.</p>

      <p>— The FamilyVault Team</p>
    `
  )
}
