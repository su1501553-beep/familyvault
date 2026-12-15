
import TranslatedText from '@/components/providers/TranslatedText'
import type { Metadata } from 'next'
import Link from 'next/link'
import { BookOpen, Upload, Users, Shield, Settings, Trash2, Search, Mail, Send, MessageCircle, Phone, ArrowRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Help Center',
  description: 'FamilyVault Help Center — guides and support for all platform features.',
}

const helpTopics = [
  {
    icon: Shield,
    title: 'Account & Authentication',
    topics: ['Creating an account', 'Verifying your email', 'Signing in', 'Password reset', 'Social sign-in (Google/Facebook)', 'Managing sessions', 'Deleting your account'],
    href: '/faq#account',
    color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  },
  {
    icon: Upload,
    title: 'Uploading Files',
    topics: ['Drag-and-drop uploads', 'Selecting multiple files', 'Upload progress', 'Supported file types', 'File size limits', 'Upload errors', 'Large file uploads'],
    href: '/faq#files',
    color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  },
  {
    icon: BookOpen,
    title: 'Organizing Files',
    topics: ['Creating folders', 'Moving and renaming files', 'Bulk file actions', 'Grid and list views', 'Sorting and filtering', 'Search by name or type', 'Favorites'],
    href: '/faq#files',
    color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  },
  {
    icon: Users,
    title: 'Family Sharing',
    topics: ['Creating a family group', 'Inviting members', 'Permission levels', 'Shared folders', 'Revoking access', 'Family notifications', 'Leaving a family group'],
    href: '/faq#sharing',
    color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  },
  {
    icon: Trash2,
    title: 'Trash & Recovery',
    topics: ['Deleting files', 'Restoring from Trash', 'Retention period', 'Permanent deletion', 'Emptying Trash', 'Recovering folders'],
    href: '/faq#trash',
    color: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  },
  {
    icon: Settings,
    title: 'Profile & Settings',
    topics: ['Editing your profile', 'Changing your password', 'Theme preferences', 'Notification settings', 'Storage usage', 'Privacy settings', 'Session management'],
    href: '/faq#account',
    color: 'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400',
  },
]

export default function HelpPage() {
  return (
    <>
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom text-center max-w-2xl mx-auto space-y-4">
         <h1 className="heading-xl">
  <TranslatedText text="Help" />{' '}
  <span className="text-gradient">
    <TranslatedText text="Center" />
  </span>
</h1>

<p className="text-muted text-lg">
  <TranslatedText text="Find guides, answers, and support for using FamilyVault." />
</p>
        </div>
      </section>

      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
            {helpTopics.map(({ icon: Icon, title, topics, href, color }) => (
              <div key={title} className="card-hover">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-3">
                  <TranslatedText text={title} />
                </h3>
                <ul className="space-y-1.5 mb-4">
                  {topics.map((t) => (
                    <li key={t} className="text-xs text-muted">• <TranslatedText text={t} /></li>
                  ))}
                </ul>
                <Link href={href} className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1">
                  <TranslatedText text="View articles"/> <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>

          {/* Contact Support */}
          <div className="card bg-slate-50 dark:bg-slate-800 max-w-3xl mx-auto">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 text-center">
              <TranslatedText text="Still Need Help?" />
            </h2>
            <p className="text-muted text-sm text-center mb-6">
              <TranslatedText text="Contact the developer directly through any of the channels below." />
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { icon: Mail, label: 'Email', href: 'mailto:mgewado@gmail.com', color: 'text-red-500' },
                { icon: Send, label: 'Telegram', href: 'https://t.me/mande96', color: 'text-blue-500' },
                { icon: MessageCircle, label: 'WhatsApp', href: 'https://wa.me/251989934325', color: 'text-green-500' },
                { icon: Phone, label: 'Phone', href: 'tel:+251989934325', color: 'text-primary-500' },
              ].map(({ icon: Icon, label, href, color }) => (
                <a
                  key={href}
                  href={href}
                  target={href.startsWith('https') ? '_blank' : undefined}
                  rel={href.startsWith('https') ? 'noopener noreferrer' : undefined}
                  className="flex flex-col items-center gap-2 p-4 bg-white dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
                >
                  <Icon className={`h-6 w-6 ${color}`} />
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    <TranslatedText text={label} />
                  </span>
                </a>
              ))}
            </div>
            <div className="mt-4 text-center">
              <Link href="/contact" className="btn-primary inline-flex text-sm">
                <TranslatedText text="Send a Message" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
