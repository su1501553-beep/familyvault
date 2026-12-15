'use client'

import { useLanguage } from '@/components/providers/LanguageProvider'
import TranslatedText from '@/components/providers/TranslatedText'
import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Search, Mail } from 'lucide-react'
import { cn } from '../../../lib/utils'

const faqData = [
  {
    category: 'Getting Started',
    items: [
      { q: 'What is FamilyVault?', a: 'FamilyVault is a digital storage platform designed to help individuals and families manage their important documents, photos, videos, music, and other digital files in one organized place.' },
      { q: 'How do I create an account?', a: 'Click "Get Started Free", fill in your name, email, and password, then verify your email address. Your private storage space will be ready immediately.' },
      { q: 'Is FamilyVault free to use?', a: 'You can create an account and start using FamilyVault. Storage capacity depends on the configured account quota. Check your dashboard for your current storage allocation.' },
      { q: 'Do I need to install any software?', a: 'No. FamilyVault runs entirely in the browser. No app installation is required, though a modern browser on any device is recommended.' },
    ],
  },
  {
    category: 'Files & Storage',
    items: [
      { q: 'What file types can I upload?', a: 'FamilyVault supports documents, PDFs, images, videos, audio files, archives, spreadsheets, presentations, and other permitted file types. Supported formats and maximum sizes depend on the configured storage policy.' },
      { q: 'Can I upload videos and large files?', a: 'Yes. Video and large file uploads are supported. Large files use multipart uploads for reliability. File size limits depend on your account quota and the configured policy.' },
      { q: 'How much storage is available?', a: 'Storage capacity depends on your configured account quota. Your dashboard displays current usage and remaining storage at all times.' },
      { q: 'What happens if storage reaches its limit?', a: 'When your quota is reached, new uploads are blocked and you receive a notification. Free space by deleting files or permanently removing items from Trash.' },
      { q: 'Can I download my stored files?', a: 'Yes. Download individual files or multiple files as ZIP archives. Downloads use secure, short-lived authorized links.' },
    ],
  },
  {
    category: 'Privacy & Security',
    items: [
      { q: 'Are my files private by default?', a: 'Yes. All uploaded files are private by default. They are only visible to others when you explicitly share them with authorized family members.' },
      { q: 'Who can see my files?', a: 'Only you can access your files unless you explicitly share a folder with a family member. Administrators can manage platform operations but do not browse private file contents unnecessarily.' },
      { q: 'How is my password stored?', a: 'Passwords are hashed using a modern, secure hashing algorithm. Plaintext passwords are never stored.' },
      { q: 'Is my data backed up?', a: 'Backup and recovery procedures are configured for the platform. Refer to the deployment documentation for specific backup schedules and retention policies.' },
    ],
  },
  {
    category: 'Family Sharing',
    items: [
      { q: 'Can I share files with family members?', a: 'Yes. Create a family group, invite members by email, and share selected folders with configurable permissions: Viewer, Contributor, or Folder Manager.' },
      { q: 'Do shared files become public?', a: 'No. Shared files are only visible to the specific family members you invite. There is no public sharing or anonymous access.' },
      { q: 'Can I revoke sharing access?', a: 'Yes. You can revoke any family member\'s access to a shared folder at any time from your sharing settings.' },
      { q: 'What permission levels are available?', a: 'Viewer (view and download), Contributor (upload and modify), Folder Manager (manage folder contents), and Family Owner (manage group and settings).' },
    ],
  },
  {
    category: 'Account & Password',
    items: [
      { q: 'How can I reset my password?', a: 'Click "Forgot Password" on the sign-in page, enter your email, and follow the secure reset link sent to your inbox. Reset links are single-use and time-limited.' },
      { q: 'Can I use Google or Facebook to sign in?', a: 'Yes. FamilyVault supports Google and Facebook OAuth when properly configured with valid OAuth application credentials.' },
      { q: 'How do I delete my account?', a: 'You can request account deletion from your account settings. This permanently removes your account and all associated files after confirmation.' },
      { q: 'Can I access files from my phone?', a: 'Yes. FamilyVault is fully responsive and works on Android phones, iPhones, tablets, and any modern browser.' },
    ],
  },
  {
    category: 'Trash & Recovery',
    items: [
      { q: 'What happens when I delete a file?', a: 'Deleted files are moved to Trash. You can restore them within the configured retention period. Permanent deletion requires confirmation.' },
      { q: 'How long are files kept in Trash?', a: 'Files are retained in Trash for the configured retention period. After that, they are permanently removed. Check your account settings for the current policy.' },
      { q: 'Can I restore a deleted file?', a: 'Yes. Go to Trash in your sidebar, find the file, and click Restore. The file will return to its original location if available.' },
    ],
  },
]

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-4 p-4 text-left bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
        aria-expanded={open}
      >
       <span className="font-medium text-slate-900 dark:text-white text-sm">
  <TranslatedText text={q} />
</span>
        <ChevronDown className={cn('h-4 w-4 text-slate-500 flex-shrink-0 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="px-4 pb-4 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 pt-3">
        <p className="text-sm text-muted leading-relaxed">
  <TranslatedText text={a} />
</p>
        </div>
      )}
    </div>
  )
}

export default function FAQPage() {
const { translate } = useLanguage()
  const [search, setSearch] = useState('')

  const filtered = faqData.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) =>
        item.q.toLowerCase().includes(search.toLowerCase()) ||
        item.a.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter((section) => section.items.length > 0)

  return (
    <>
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom text-center max-w-2xl mx-auto space-y-5">
          <h1 className="heading-xl">
            <TranslatedText text="Frequently Asked" /> 
            <span className="text-gradient"><TranslatedText text="Questions" /></span>
          </h1>
          <p className="text-muted">
            <TranslatedText text="Find answers to common questions about FamilyVault." />
          </p>
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
             placeholder={translate('Search questions...')}value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-11"
            />
          </div>
        </div>
      </section>

      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom max-w-3xl mx-auto space-y-10">
          {filtered.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted">
               <TranslatedText text="No results found for" /> &quot;{search}&quot;.
              </p>
              <Link href="/contact" className="btn-primary inline-flex mt-4">
                <Mail className="h-4 w-4" />
                <TranslatedText text="Ask a Question" />
              </Link>
            </div>
          ) : (
            filtered.map(({ category, items }) => (
              <div key={category}>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 pb-2 border-b border-slate-100 dark:border-slate-700">
               <TranslatedText text={category} />
                </h2>
                <div className="space-y-2">
                  {items.map(({ q, a }) => <FAQItem key={q} q={q} a={a} />)}
                </div>
              </div>
            ))
          )}
          <div className="card bg-primary-50 dark:bg-primary-900/20 border-primary-100 dark:border-primary-800 text-center">
            <p className="font-semibold text-slate-900 dark:text-white mb-2">
              <TranslatedText text="Still have questions?" />
            </p>
            <p className="text-sm text-muted mb-4">
              <TranslatedText text="Contact the developer directly and get a personal response." />
            </p>
            <Link href="/contact" className="btn-primary inline-flex">
              <Mail className="h-4 w-4" />
              <TranslatedText text="Contact Us" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
