

import TranslatedText from '@/components/providers/TranslatedText'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'FamilyVault Terms of Service.',
}

export default function TermsPage() {
  const sections = [
    { title: '1. Acceptance of Terms', content: 'By creating an account or using FamilyVault, you agree to these Terms of Service. If you do not agree, do not use the platform. These terms may be updated over time; continued use constitutes acceptance.' },
    { title: '2. Account Registration', content: 'You must provide accurate information when registering. You are responsible for maintaining the security of your account credentials. Do not share your password. Notify us immediately of unauthorized access at mgewado@gmail.com.' },
    { title: '3. Permitted Use', content: 'FamilyVault is for personal and family digital file storage. You may use it to store, organize, and share your own files and files you have the right to store. You may not use FamilyVault to store or distribute illegal content, copyrighted material without authorization, malware, or content that violates applicable laws.' },
    { title: '4. File Storage and Content', content: 'You retain ownership of the files you upload. By uploading, you grant FamilyVault the limited right to store and transmit your files to provide the service. You are solely responsible for the content you upload and store.' },
    { title: '5. Storage Quotas', content: 'Your account has a configured storage quota. When the quota is reached, uploads are blocked. You are responsible for managing your storage usage within the allocated limits.' },
    { title: '6. Family Sharing', content: 'When you invite family members and share content, you are responsible for the access you grant. Only share content you own or have the right to share. You can revoke sharing access at any time.' },
    { title: '7. Prohibited Activities', content: 'You may not: attempt to access other users\' files without authorization; reverse engineer or compromise the platform; use automated tools to abuse upload or download limits; share account credentials; distribute illegal, harmful, or abusive content.' },
    { title: '8. Service Availability', content: 'FamilyVault is provided on an as-available basis. We do not guarantee uninterrupted or error-free service. Planned maintenance may temporarily affect availability.' },
    { title: '9. Limitation of Liability', content: 'FamilyVault is provided without warranties of any kind. The developer is not liable for data loss, unauthorized access from account compromises, or service interruptions beyond reasonable control. Maintain your own backups of important files.' },
    { title: '10. Account Termination', content: 'You may delete your account at any time from account settings. The developer may suspend or terminate accounts that violate these terms. Termination results in deletion of your files according to the configured data retention procedure.' },
    { title: '11. Changes to Terms', content: 'These terms may be updated. Material changes will be communicated through the platform. Continued use after changes constitutes acceptance.' },
    { title: '12. Contact', content: 'Questions about these terms:\n\nEmail: mgewado@gmail.com\nDeveloper: Mandela Gewado\nWebsite: https://mande25.site.je' },
  ]

  return (
    <>
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom max-w-3xl mx-auto text-center space-y-4">
          <h1 className="heading-xl">
  <TranslatedText text="Terms of" />{' '}
  <span className="text-gradient">
    <TranslatedText text="Service" />
  </span>
</h1>
        <p className="text-muted">
  <TranslatedText text="Last updated: October 2026" />
</p>
<p className="text-muted">
  <TranslatedText text="Please read these terms carefully before using FamilyVault." />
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
  {content.split('\n').map((line, index) =>
    line.trim() ? (
      <p key={index}>
        <TranslatedText text={line} />
      </p>
    ) : null
  )}
</div>
            </div>
          ))}
          <div className="card bg-slate-50 dark:bg-slate-800 text-center mt-10">
<p className="text-sm text-muted mb-3">
  <TranslatedText text="Questions about these terms?" />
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
