
'use client'

import { useLanguage } from '@/components/providers/LanguageProvider'
import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import {
  HelpCircle,
  MessageSquare,
  Send,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  LifeBuoy,
  FileText,
  RefreshCw,
  UserPlus,
  HardDrive,
  Upload,
  FolderOpen,
  Users,
  ShieldCheck,
  Trash2,
  Download,
  Settings,
  ChevronRight,
  Cloud,
  Lock,
  BookOpen,
  CircleHelp,
  ExternalLink,
} from 'lucide-react'

type Category =
  | 'ACCOUNT'
  | 'FILE_STORAGE'
  | 'FAMILY_SHARING'
  | 'SECURITY'
  | 'BILLING'
  | 'OTHER'

type Inquiry = {
  id: string
  subject: string
  category: string
  message?: string
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  createdAt: string
}

type Profile = {
  name: string
  email: string
}

const categories: { value: Category; label: string }[] = [
  { value: 'ACCOUNT', label: 'Account & Profile' },
  { value: 'FILE_STORAGE', label: 'Files & Storage' },
  { value: 'FAMILY_SHARING', label: 'Family Sharing' },
  { value: 'SECURITY', label: 'Security & Privacy' },
  { value: 'BILLING', label: 'Billing' },
  { value: 'OTHER', label: 'Other' },
]

const guideSteps = [
  {
    number: '01',
    title: 'Create your account',
    description:
      'Register for FamilyVault, verify your email if requested, and sign in to your personal dashboard.',
    icon: UserPlus,
    href: '/register',
    link: 'Create an account',
  },
  {
    number: '02',
    title: 'Choose your storage provider',
    description:
      'Open Settings to choose Google Drive or Supabase Storage. Google Drive is the recommended default.',
    icon: HardDrive,
    href: '/dashboard/settings',
    link: 'Open settings',
  },
  {
    number: '03',
    title: 'Upload your files',
    description:
      'Upload your photos, documents, videos, and other supported files. You can organize uploads into folders.',
    icon: Upload,
    href: '/dashboard/files',
    link: 'Open my files',
  },
  {
    number: '04',
    title: 'Organize and manage',
    description:
      'Create folders, find recent files, mark favorites, download files, and manage your stored content.',
    icon: FolderOpen,
    href: '/dashboard/folders',
    link: 'Manage folders',
  },
  {
    number: '05',
    title: 'Share with family',
    description:
      'Use FamilyVault family and sharing features to connect with family members and manage shared content.',
    icon: Users,
    href: '/dashboard/family',
    link: 'Open family',
  },
]

const quickLinks = [
  {
    title: 'My Files',
    description: 'Browse and manage uploaded files.',
    icon: FileText,
    href: '/dashboard/files',
  },
  {
    title: 'Storage',
    description: 'Review your storage information.',
    icon: Cloud,
    href: '/dashboard/storage',
  },
  {
    title: 'Family',
    description: 'Manage your family connections.',
    icon: Users,
    href: '/dashboard/family',
  },
  {
    title: 'Shared by Me',
    description: 'Review files you have shared.',
    icon: Upload,
    href: '/dashboard/shared-by-me',
  },
  {
    title: 'Shared with Me',
    description: 'Access files shared with you.',
    icon: Download,
    href: '/dashboard/shared-with-me',
  },
  {
    title: 'Account Settings',
    description: 'Manage your preferences and storage provider.',
    icon: Settings,
    href: '/dashboard/settings',
  },
]

const faqs = [
  {
    question: 'Which storage provider should I choose?',
    answer:
      'Google Drive is the recommended default provider for new users. Supabase Storage is also available as an alternative. Choose the provider that best suits your needs.',
  },
  {
    question: 'Do I need to connect Google Drive immediately?',
    answer:
      'No. You can create your FamilyVault account first. Connect your Google account when you choose Google Drive and need to use its storage features.',
  },
  {
    question: 'What happens when I change my storage provider?',
    answer:
      'Changing your selected provider affects future uploads. Files already stored remain with their original provider. Changing providers does not automatically move existing files.',
  },
  {
    question: 'Can I access files stored with different providers?',
    answer:
      'FamilyVault is designed to let you manage files from their respective storage providers. Existing files remain associated with the provider used when they were uploaded.',
  },
  {
    question: 'Can I organize files into folders?',
    answer:
      'Yes. Use the Folders section to organize your content and make it easier to find files.',
  },
  {
    question: 'Can I download my files?',
    answer:
      'Yes. Use the download action available for files you are allowed to access.',
  },
  {
    question: 'What happens when I delete a file?',
    answer:
      'Deleted files may appear in Trash, where available actions let you restore or permanently remove them. Check the Trash section before assuming a deleted file is permanently gone.',
  },
  {
    question: 'How can I protect my account?',
    answer:
      'Use a strong, unique password, keep your email account secure, and consider enabling two-factor authentication in your profile settings.',
  },
  {
    question: 'How do I contact support?',
    answer:
      'Use the Contact Support form on this page. Select a category, describe your issue, and submit your request. You can check its status in your support-request history.',
  },
]

export default function HelpPage() {
const { translate, language } = useLanguage()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState<Category>('ACCOUNT')
  const [message, setMessage] = useState('')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadHelpData = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/help', {
        cache: 'no-store',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to load help information.')
      }

      setProfile(result.profile)
      setInquiries(result.inquiries || [])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load help information.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHelpData()
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (subject.trim().length < 3) {
      setError('Please enter a subject with at least 3 characters.')
      return
    }

    if (message.trim().length < 10) {
      setError('Please provide at least 10 characters in your message.')
      return
    }

    try {
      setSubmitting(true)

      const response = await fetch('/api/help', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: subject.trim(),
          category,
          message: message.trim(),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to submit your request.')
      }

      setSuccess(result.message || 'Your support request was submitted.')
      setSubject('')
      setCategory('ACCOUNT')
      setMessage('')

      await loadHelpData()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusStyle = (status: Inquiry['status']) => {
    switch (status) {
      case 'RESOLVED':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
      case 'CLOSED':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
      default:
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 md:p-6">
      {/* Page heading */}
      <div>
        <div className="mb-2 flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
            <HelpCircle className="h-6 w-6" />
          </div>

          <div>
         <h1 className="text-2xl font-bold">{translate('Help & Support')}</h1>
            <p className="text-sm text-muted">
             {translate('Learn how to use FamilyVault and get help when you need it.')}
            </p>
          </div>
        </div>
      </div>

      {/* Welcome section */}
      <section className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 p-5 dark:border-blue-900/40 dark:from-blue-950/40 dark:to-indigo-950/30 md:p-7">
        <div className="max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-gray-900/60 dark:text-blue-300">
            <BookOpen className="h-4 w-4" />
            {translate('FamilyVault User Guide')}
          </div>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-white md:text-3xl">
            {translate('Welcome to FamilyVault')}
          </h2>

          <p className="mt-3 text-sm leading-7 text-gray-600 dark:text-gray-300 md:text-base">
            {translate('FamilyVault helps you manage your digital files and share content with family. If you are new here, follow this guide to understand the main features and get started.')}
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="#getting-started"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              {translate('Start the guide')}
              <ChevronRight className="h-4 w-4" />
            </a>

            <Link
              href="/faq"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {translate('Frequently asked questions')}
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Getting started */}
      <section id="getting-started" className="space-y-4 scroll-mt-6">
        <div>
          <h2 className="text-xl font-bold">{translate('Getting started')}</h2>
          <p className="mt-1 text-sm text-muted">
            {translate('Follow these five steps to start using FamilyVault.')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {guideSteps.map((step) => {
            const Icon = step.icon

            return (
              <div
                key={step.number}
                className="card flex gap-4 p-5"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 text-xs font-bold tracking-wider text-blue-600 dark:text-blue-400">
                    {translate('STEP')} {step.number}
                  </div>

                  <h3 className="font-semibold">{translate(step.title)}</h3>

                  <p className="mt-2 text-sm leading-6 text-muted">
                    {translate(step.description)}
                  </p>

                  <Link
                    href={step.href}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    {translate(step.link)}
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Storage providers */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">{translate('Understand your storage options')}</h2>
          <p className="mt-1 text-sm text-muted">
            {translate('FamilyVault supports two storage providers.')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <Cloud className="h-6 w-6" />
                </div>
                <h3 className="font-semibold"> {translate('Google Drive')}</h3>
              </div>

              <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                {translate('Recommended')}
              </span>
            </div>

            <p className="text-sm leading-6 text-muted">
              {translate('Connect your Google account and store new FamilyVault uploads in your connected Google Drive. You control the Google account connection.')}
            </p>

            <ul className="space-y-2 text-sm text-muted">
              <li className="flex gap-2">
                <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                {translate('Uses your connected Google account')}
              </li>
              <li className="flex gap-2">
                <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                {translate('Requires Google authorization')}
              </li>
            </ul>
          </div>

          <div className="card space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
                <HardDrive className="h-6 w-6" />
              </div>
              <h3 className="font-semibold"> {translate('Supabase Storage')}</h3>
            </div>

            <p className="text-sm leading-6 text-muted">
          {translate("Use FamilyVault's Supabase Storage integration as an alternative storage provider.")}
            </p>

            <ul className="space-y-2 text-sm text-muted">
              <li className="flex gap-2">
                <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                {translate('Available as an alternative')}
              </li>
              <li className="flex gap-2">
                <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                {translate('Does not require connecting your personal Google Drive')}
              </li>
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="text-sm leading-6 text-amber-900 dark:text-amber-200">
              <strong>{translate('Important')}:</strong> {translate('Changing your storage provider affects future uploads only. Existing files remain with their original storage provider. Switching providers does not automatically migrate existing files.')}
            </div>
          </div>
        </div>

        <Link
          href="/dashboard/settings"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
           {translate('Manage storage settings')}
          <ChevronRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Quick links */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold"> {translate('Explore FamilyVault')}</h2>
          <p className="mt-1 text-sm text-muted">
            {translate('Quickly access the main areas of your dashboard.')}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                className="card flex items-center gap-3 transition hover:border-blue-300 hover:shadow-sm dark:hover:border-blue-800"
              >
                <div className="rounded-lg bg-gray-100 p-3 text-blue-600 dark:bg-gray-800 dark:text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold">{translate(item.title)}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {translate(item.description)}
                  </p>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            )
          })}
        </div>
      </section>

      {/* Helpful things to know */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold"> {translate('Helpful things to know')}</h2>
          <p className="mt-1 text-sm text-muted">
            {translate('A few important tips for managing your FamilyVault account.')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="card flex gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-green-600" />
            <div>
              <h3 className="font-semibold"> {translate('Protect your account')}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                {translate('Use a strong password, protect your email account, and enable two-factor authentication if available.')}
              </p>
              <Link
                href="/dashboard/profile"
                className="mt-2 inline-block text-sm font-semibold text-blue-600 dark:text-blue-400"
              >
                {translate('Manage your profile')}
              </Link>
            </div>
          </div>

          <div className="card flex gap-3">
            <FolderOpen className="h-5 w-5 shrink-0 text-blue-600" />
            <div>
              <h3 className="font-semibold"> {translate('Keep files organized')}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                {translate('Use folders and favorites to make your files easier to find. Review your recent files regularly.')}
              </p>
              <Link
                href="/dashboard/folders"
                className="mt-2 inline-block text-sm font-semibold text-blue-600 dark:text-blue-400"
              >
                {translate('Organize files')}
              </Link>
            </div>
          </div>

          <div className="card flex gap-3">
            <Users className="h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <h3 className="font-semibold"> {translate('Review sharing access')}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                {translate('Share files only with people you trust. Review your shared content and access permissions.')}
              </p>
              <Link
                href="/dashboard/shared-by-me"
                className="mt-2 inline-block text-sm font-semibold text-blue-600 dark:text-blue-400"
              >
                {translate('Review shared files')}
              </Link>
            </div>
          </div>

          <div className="card flex gap-3">
            <Trash2 className="h-5 w-5 shrink-0 text-orange-600" />
            <div>
              <h3 className="font-semibold"> {translate('Check your Trash')}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                {translate('Visit Trash to review deleted files. Restore items when available or permanently delete them when appropriate.')}
              </p>
              <Link
                href="/dashboard/trash"
                className="mt-2 inline-block text-sm font-semibold text-blue-600 dark:text-blue-400"
              >
                 {translate('Open Trash')}
              </Link>
            </div>
          </div>

          <div className="card flex gap-3">
            <Lock className="h-5 w-5 shrink-0 text-purple-600" />
            <div>
              <h3 className="font-semibold"> {translate('Understand your privacy')}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                {translate('Read how FamilyVault handles account information and connected storage services.')}
              </p>
              <Link
                href="/privacy"
                className="mt-2 inline-block text-sm font-semibold text-blue-600 dark:text-blue-400"
              >
                {translate('Read privacy policy')}
              </Link>
            </div>
          </div>

          <div className="card flex gap-3">
            <CircleHelp className="h-5 w-5 shrink-0 text-blue-600" />
            <div>
              <h3 className="font-semibold"> {translate('Need more information?')}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                {translate('Browse common questions or contact the support team if you cannot find the answer.')}
              </p>
              <Link
                href="/faq"
                className="mt-2 inline-block text-sm font-semibold text-blue-600 dark:text-blue-400"
              >
                {translate('Browse FAQs')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently asked questions */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold"> {translate('Frequently asked questions')}</h2>
          <p className="mt-1 text-sm text-muted">
            {translate('Quick answers to common FamilyVault questions.')}
          </p>
        </div>

        <div className="card divide-y divide-gray-200 dark:divide-gray-800">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-4 first:pt-0 last:pb-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                <span>{translate(faq.question)}</span>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-90" />
              </summary>

              <p className="mt-3 pr-6 text-sm leading-7 text-muted">
                {translate(faq.answer)}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Contact support and request history */}
      <section id="contact-support" className="space-y-4 scroll-mt-6">
        <div>
          <h2 className="text-xl font-bold"> {translate('Contact Support')}</h2>
          <p className="mt-1 text-sm text-muted">
            {translate('Still need help? Send a message and review your support requests.')}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card space-y-5 lg:col-span-2">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <MessageSquare className="h-5 w-5 text-blue-500" />
                {translate('Submit a support request')}
              </h3>
              <p className="mt-1 text-sm text-muted">
                {translate('Describe your problem and our support team can review it.')}
              </p>
            </div>

            {profile && (
              <div className="rounded-xl bg-gray-50 p-4 text-sm dark:bg-gray-800/50">
                <p><strong>{translate('Name')}:</strong> {profile.name}</p>
                <p className="mt-1"><strong>{translate('Email')}:</strong> {profile.email}</p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400"
              >
                <AlertCircle className="h-5 w-5 shrink-0" />
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="flex gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-400"
              >
                <CheckCircle className="h-5 w-5 shrink-0" />
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="category"
                  className="mb-2 block text-sm font-medium"
                >
                  {translate('Support category')}
                </label>

                <select
                  id="category"
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as Category)
                  }
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900"
                >
                  {categories.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="subject"
                  className="mb-2 block text-sm font-medium"
                >
                  {translate('Subject')}
                </label>

                <input
                  id="subject"
                  type="text"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder={translate('What do you need help with?')}
                  maxLength={120}
                  required
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900"
                />
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="mb-2 block text-sm font-medium"
                >
                  {translate('Your message')}
                </label>

                <textarea
                  id="message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder={translate('Explain your problem in detail...')}
                  rows={6}
                  maxLength={5000}
                  required
                  className="w-full resize-y rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900"
                />

               <p className="mt-1 text-right text-xs text-muted">
{`${message.length}/5000`}
</p>
              </div>

              <button
                type="submit"
                disabled={submitting || loading || !profile}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {translate('Submitting...')}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {translate('Submit Support Request')}
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <div className="card space-y-3">
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-5 w-5 text-blue-500" />
                <h3 className="font-semibold">{translate('Support information')}</h3>
              </div>

              <p className="text-sm leading-6 text-muted">
                {translate('Your support message is associated with your account. Provide enough information to help us understand the issue.')}
              </p>

              <div className="flex items-start gap-2 text-sm text-muted">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {translate('Check your request history for status updates.')}
                </span>
              </div>

              <div className="flex items-start gap-2 text-sm text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {translate('Never include your password, verification codes, or private access tokens in a support message.')}
                </span>
              </div>
            </div>

            <div className="card space-y-3">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-500" />
                <h3 className="font-semibold">{translate('Your support requests')}</h3>

                <button
                  type="button"
                  onClick={loadHelpData}
                  disabled={loading}
                  aria-label={translate('Refresh support requests')}
                  className="ml-auto rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  />
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {translate('Loading requests...')}
                </div>
              ) : inquiries.length === 0 ? (
                <p className="py-5 text-center text-sm text-muted">
                  {translate("You haven't submitted any support requests yet.")}
                </p>
              ) : (
                <div className="space-y-3">
                  {inquiries.map((inquiry) => (
                    <div
                      key={inquiry.id}
                      className="rounded-xl border border-gray-200 p-3 dark:border-gray-700"
                    >
                      <p className="text-sm font-medium">
                        {inquiry.subject}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {translate(inquiry.category.replaceAll('_', ' '))}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusStyle(inquiry.status)}`}
                        >
                          {translate(inquiry.status.replaceAll('_', ' '))}
                        </span>

                        <span className="text-xs text-muted">
                        {new Date(inquiry.createdAt).toLocaleDateString(
  language === 'am' ? 'am-ET' : 'en-US'
)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Legal information */}
      <footer className="border-t border-gray-200 pt-5 dark:border-gray-800">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted">
          <Link href="/privacy" className="hover:text-blue-600">
            {translate('Privacy Policy')}
          </Link>
          <Link href="/terms" className="hover:text-blue-600">
            {translate('Terms of Service')}
          </Link>
          <Link href="/faq" className="hover:text-blue-600">
            {translate('FAQs')}
          </Link>
        </div>

        <p className="mt-3 text-center text-xs text-muted">
          {translate('FamilyVault Help Center')}
        </p>
      </footer>
    </div>
  )
}
