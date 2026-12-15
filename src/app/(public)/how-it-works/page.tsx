
import TranslatedText from '@/components/providers/TranslatedText'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Shield, Upload, Users, Search, Share2, FolderOpen, Check, ArrowRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'How It Works',
  description: 'Learn how FamilyVault works — from account creation to file sharing.',
}

const steps = [
  {
    number: '01',
    icon: Shield,
    title: 'Create Your Account',
    description: 'Register with your full name, email address, and a secure password. Verify your email to activate your account and access your private storage space.',
    details: ['Fill in your name and email', 'Choose a strong password', 'Verify your email address', 'Your storage is ready immediately'],
  },
  {
    number: '02',
    icon: Upload,
    title: 'Upload Your Files',
    description: 'Upload files using drag-and-drop or the file picker. Single or multiple files, any supported format. Watch progress in real time.',
    details: ['Drag and drop or click to upload', 'Multiple files at once', 'Progress shown in real time', 'Files are private by default'],
  },
  {
    number: '03',
    icon: FolderOpen,
    title: 'Organize Into Folders',
    description: 'Create folders for different family members, events, or categories. Move, rename, and nest folders to match your organization style.',
    details: ['Create folders and subfolders', 'Move files between folders', 'Use breadcrumb navigation', 'Sort and filter by type or date'],
  },
  {
    number: '04',
    icon: Search,
    title: 'Find Files Instantly',
    description: 'Search by filename, category, or date. Filter by file type, size, or sharing status. Smart search returns results as you type.',
    details: ['Search by name or category', 'Filter by file type and date', 'Quick access to recent files', 'Bookmark favorites'],
  },
  {
    number: '05',
    icon: Users,
    title: 'Invite Family Members',
    description: 'Create a family group and invite members by email. They receive an invitation and can accept to join your shared family space.',
    details: ['Create a family group', 'Invite by email address', 'Members accept or decline', 'Manage membership anytime'],
  },
  {
    number: '06',
    icon: Share2,
    title: 'Share Selected Content',
    description: 'Share individual folders with specific family members. Choose their permission level — viewer, contributor, or folder manager. Revoke anytime.',
    details: ['Choose what to share', 'Set view or edit permissions', 'Personal files stay private', 'Revoke access at any time'],
  },
]

export default function HowItWorksPage() {
  return (
    <>
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom text-center max-w-3xl mx-auto space-y-5">
          <h1 className="heading-xl"> <TranslatedText text="How" /> <span className="text-gradient"> <TranslatedText text="FamilyVault"/></span> <TranslatedText text="Works" /> </h1>
          <p className="text-muted text-lg">
           <TranslatedText text="From registration to organized family sharing — here&apos;s everything you need to know." />
          </p>
        </div>
      </section>

      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom max-w-4xl mx-auto space-y-12">
          {steps.map(({ number, icon: Icon, title, description, details }, index) => (
            <div key={number} className={`flex flex-col md:flex-row gap-8 items-start ${index % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
              <div className="flex-shrink-0">
                <div className="relative w-20 h-20">
                  <div className="w-20 h-20 bg-primary-600 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-200 dark:shadow-primary-900/50">
                    <Icon className="h-10 w-10 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-navy-900 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    {number.replace('0', '')}
                  </div>
                </div>
              </div>
              <div className="flex-1 space-y-4">
                <div>
                  <span className="text-xs font-semibold text-primary-500 uppercase tracking-wider"><TranslatedText text={`Step ${number}`} /></span>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    <TranslatedText text={title} />
                  </h2>
                </div>
                <p className="text-muted leading-relaxed">
                  <TranslatedText text={description} />
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {details.map((detail) => (
                    <li key={detail} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <TranslatedText text={detail} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section-padding bg-gradient-to-r from-primary-600 to-navy-700">
        <div className="container-custom text-center space-y-5">
          <h2 className="text-3xl font-bold text-white">
            <TranslatedText text="Ready to Get Organized?" />
          </h2>
          <p className="text-primary-100">
            <TranslatedText text="Create your account and start in minutes." />
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register" className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-all shadow-lg">
              <Shield className="h-5 w-5" />
              <TranslatedText text="Get Started Free" />
            </Link>
            <Link href="/features" className="inline-flex items-center gap-2 px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-all">
              <TranslatedText text="View All Features" />
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
