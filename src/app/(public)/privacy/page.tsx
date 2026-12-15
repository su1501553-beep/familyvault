
import TranslatedText from '@/components/providers/TranslatedText'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'FamilyVault Privacy Policy — how we handle your data.',
}

export default function PrivacyPage() {
  const sections = [
    {
      title: '1. Information We Collect',
      content: `When you create an account, we collect your name, email address, and password (stored securely as a hash). If you choose to sign in with Google or Facebook, we receive the profile information permitted by those services.

When you use FamilyVault, we also collect file metadata (filenames, sizes, types, upload dates), folder structures, sharing configurations, storage usage, and usage logs necessary for platform operation.

We do not intentionally collect sensitive personal data beyond what you voluntarily upload.`,
    },
    {
      title: '2. How We Use Your Information',
      content: `We use your information to operate and maintain your account, provide file storage and retrieval services, process family invitations and sharing configurations, send account-related notifications (verification, password recovery, security alerts), enforce storage quotas, and improve the platform.

We do not sell your personal data to third parties.`,
    },
    {
      title: '3. File Storage and Privacy',
      content: `All uploaded files are stored in private object storage. Files are not publicly accessible by URL. Every file access requires authenticated authorization.

Your personal files are visible only to you unless you explicitly share them with authorized family members. Shared items are visible only to the specific recipients you designate.`,
    },
    {
      title: '4. Data Sharing',
      content: `We share your data only with:
- Cloud infrastructure providers necessary to operate the platform (storage, database, email delivery)
- Family members you explicitly invite and share content with
- Authorized administrators for platform management and support

We do not share your data with advertisers or unrelated third parties.`,
    },
    {
      title: '5. Cookies and Local Storage',
      content: `FamilyVault uses cookies and local storage for session management, authentication tokens, and theme preferences. These are necessary for the platform to function correctly.

You can manage cookie preferences from the Cookie Preferences page. Disabling essential cookies may prevent the platform from functioning.`,
    },
    {
      title: '6. Data Retention',
      content: `Account data and files are retained while your account is active. Deleted files are retained in Trash for the configured retention period before permanent removal.

When you delete your account, your files and personal data are scheduled for permanent deletion according to the configured account deletion procedure.`,
    },
    {
      title: '7. Security',
      content: `We implement authentication, server-side authorization, secure password hashing, HTTPS in production, session management, rate limiting, and private object storage.

No internet transmission or storage system is completely secure. We work to protect your data but cannot guarantee absolute security.`,
    },
    {
      title: '8. Your Rights',
      content: `You may access, correct, or delete your personal data through your account settings. You may request account deletion from the settings page. You may export your data where supported.

For privacy-related requests or concerns, contact us at mgewado@gmail.com.`,
    },
    {
      title: '9. Children\'s Privacy',
      content: `FamilyVault is not intended for children under 13 without parental consent. If you believe a child has created an account without appropriate consent, contact us to request account removal.`,
    },
    {
      title: '10. Changes to This Policy',
      content: `We may update this Privacy Policy as the platform evolves. Material changes will be communicated through in-app notifications or email. Continued use after changes constitutes acceptance of the updated policy.`,
    },
    {
      title: '11. Contact',
      content: `For privacy questions or concerns:\n\nEmail: mgewado@gmail.com\nDeveloper: Mandela Gewado\nWebsite: https://mande25.site.je`,
    },
  ]

  return (
    <>
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom max-w-3xl mx-auto text-center space-y-4">
        <h1 className="heading-xl">
  <TranslatedText text="Privacy" />{' '}
  <span className="text-gradient">
    <TranslatedText text="Policy" />
  </span>
</h1>
        <p className="text-muted">
  <TranslatedText text="Last updated: October 2026" />
</p>

<p className="text-muted">
  <TranslatedText text="This policy explains how FamilyVault collects, uses, and protects your personal information." />
</p>
        </div>
      </section>

      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom max-w-3xl mx-auto space-y-8">
          {sections.map(({ title, content }) => (
            <div key={title} className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                <TranslatedText text={title} />
              </h2>
           <div className="text-sm text-muted leading-relaxed whitespace-pre-line">
  {content.split('\n').map((line, index) => {
    if (!line.trim()) return null

    const isBullet = line.startsWith('- ')
    const text = isBullet ? line.slice(2) : line

    return (
      <p key={index}>
        {isBullet && '• '}
        <TranslatedText text={text} />
      </p>
    )
  })}
</div>
            </div>
          ))}
          <div className="card bg-slate-50 dark:bg-slate-800 text-center mt-10">
            <p className="text-sm text-muted mb-3">
              <TranslatedText text="Questions about this policy?" />
            </p>
            <Link href="/contact" className="btn-primary inline-flex text-sm">
              <TranslatedText text="Contact Us" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
