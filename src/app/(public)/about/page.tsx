
import type { Metadata } from 'next'
import Link from 'next/link'
import DeveloperProfile from '@/components/about/DeveloperProfile'
import {
  Shield,
  Globe,
  Mail,
  Heart,
  Eye,
  Zap,
  CheckCircle,
  Star,
  Users,
  BookOpen,
  Lock,
  ArrowRight,
  Target,
  Lightbulb,
} from 'lucide-react'
import TranslatedText from '@/components/providers/TranslatedText'
export const metadata: Metadata = {
  title: 'About',
  description:
    'Learn about FamilyVault — the family digital storage platform built by Mandela Gewado.',
}

const values = [
  {
    icon: Lock,
    title: 'Privacy',
    description:
      'Give users full control over their personal files. Nothing is shared without explicit permission.',
    color:
      'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  },
  {
    icon: Globe,
    title: 'Accessibility',
    description:
      'Design a platform that works across supported devices — desktop, tablet, and mobile.',
    color:
      'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  },
  {
    icon: Zap,
    title: 'Simplicity',
    description:
      'Make file organization and management straightforward with a clean, intuitive interface.',
    color:
      'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
  },
  {
    icon: Shield,
    title: 'Reliability',
    description:
      'Prioritize dependable storage operations, consistent performance, and recovery procedures.',
    color:
      'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  },
  {
    icon: Eye,
    title: 'Transparency',
    description:
      'Explain storage policies, limitations, and permissions clearly — no hidden surprises.',
    color:
      'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400',
  },
  {
    icon: Star,
    title: 'Continuous Improvement',
    description:
      'Improve usability, functionality, and security over time based on real user needs.',
    color:
      'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  },
]

const audiences = [
  {
    icon: Heart,
    label: 'Families preserving shared memories',
  },
  {
    icon: BookOpen,
    label: 'Individuals organizing personal documents',
  },
  {
    icon: Users,
    label: 'Parents managing permitted family records',
  },
  {
    icon: Star,
    label: 'Students organizing study materials',
  },
  {
    icon: Globe,
    label: 'Households storing photographs and videos',
  },
  {
    icon: CheckCircle,
    label: 'Family members sharing selected files',
  },
  {
    icon: Zap,
    label: 'Users wanting a centralized file-management interface',
  },
]

const benefits = [
  'One place for different file categories',
  'Easier organization using folders',
  'Searchable file collections',
  'Convenient uploads and downloads',
  'Controlled family sharing',
  'Private personal storage',
  'Responsive access from any device',
  'Centralized storage monitoring',
  'Account management and recovery tools',
]

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-primary-50 to-white py-20 dark:from-navy-950 dark:to-slate-900">
        <div className="container-custom mx-auto max-w-3xl space-y-5 text-center">
          <div className="badge mx-auto bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
            <TranslatedText text="About FamilyVault" />
          </div>

          <h1 className="heading-xl">
            <TranslatedText text="Built for Families" />,{' '}
            <span className="text-gradient">
              <TranslatedText text="Designed for Everyone" />
            </span>
          </h1>

          <p className="text-lg leading-relaxed text-muted">
            <TranslatedText text="FamilyVault is a family-oriented digital storage platform designed to help individuals and families manage their important digital information in one convenient place." />
          </p>
        </div>
      </section>

      {/* About */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom mx-auto max-w-4xl space-y-6">
          <div className="prose prose-slate max-w-none dark:prose-invert">
            <p className="text-lg leading-relaxed text-muted">
              <TranslatedText text="From personal documents and family photographs to videos, music, and other digital files, FamilyVault provides tools for organizing, accessing, and selectively sharing digital content." />
            </p>

            <p className="leading-relaxed text-muted">
              <TranslatedText text="The platform combines personal storage with shared family folders, allowing users to maintain privacy while collaborating with authorized family members. FamilyVault aims to make digital file management more organized, accessible, and convenient across supported devices." />
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50">
        <div className="container-custom">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-2">
            <div className="card space-y-4 border-l-4 border-primary-500">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100 dark:bg-primary-900/30">
                  <Target className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                </div>

                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  <TranslatedText text="Our Mission" />
                </h2>
              </div>

              <p className="leading-relaxed text-muted">
                <TranslatedText text="Our mission is to make personal and family digital storage simpler, more organized, and accessible — helping people preserve important information and memories while maintaining full control over how their files are shared." />
              </p>
            </div>

            <div className="card space-y-4 border-l-4 border-navy-500">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 dark:bg-navy-900/30">
                  <Lightbulb className="h-5 w-5 text-navy-700 dark:text-navy-300" />
                </div>

                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  <TranslatedText text="Our Vision" />
                </h2>
              </div>

              <p className="leading-relaxed text-muted">
                <TranslatedText text="Our vision is to create a convenient and dependable digital space where families can organize their documents and memories, stay connected through shared content, and manage their digital lives more effectively." />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="heading-lg mb-4">
              <TranslatedText text="Our Values" />
            </h2>

            <p className="text-muted">
              <TranslatedText text="The principles that guide every decision in building FamilyVault." />
            </p>
          </div>

          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {values.map(
              ({ icon: Icon, title, description, color }) => (
                <div key={title} className="card-hover">
                  <div
                    className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>

                  <h3 className="mb-2 font-bold text-slate-900 dark:text-white">
                    <TranslatedText text={title} />
                  </h3>

                  <p className="text-sm leading-relaxed text-muted">
                    <TranslatedText text={description} />
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* Who Can Use It */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50">
        <div className="container-custom">
          <div className="mx-auto flex max-w-5xl flex-col items-start gap-12 lg:flex-row">
            <div className="flex-1 space-y-5">
              <h2 className="heading-lg">
                <TranslatedText text="Who Can Use FamilyVault?" />
              </h2>

              <p className="leading-relaxed text-muted">
               <TranslatedText text="FamilyVault is designed for anyone who wants a more organized approach to managing digital files." />{' '}
<TranslatedText text="Appropriate account permissions, storage capacity, and supported file types apply to all users." />
              </p>

              <ul className="space-y-3">
                {audiences.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3 text-slate-700 dark:text-slate-300"
                  >
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900/30">
                      <Icon className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                    </div>

                    <span className="text-sm">
                      <TranslatedText text={label} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex-1 space-y-4">
              <h2 className="heading-lg">
                <TranslatedText text="What Makes It Useful?" />
              </h2>

              <p className="text-sm leading-relaxed text-muted">
                <TranslatedText text="FamilyVault combines several useful tools in one place, rather than requiring multiple separate services for different file types." />
              </p>

              <ul className="space-y-2.5">
                {benefits.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-500" />
                    <TranslatedText text={item} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Developer */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom mx-auto max-w-4xl">
          <DeveloperProfile />
        </div>
      </section>

      {/* CTA */}
      <section className="section-padding bg-gradient-to-r from-primary-600 to-navy-700">
        <div className="container-custom space-y-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-200">
            <TranslatedText text="Get Started" />
          </p>

          <h2 className="text-3xl font-bold text-white md:text-4xl">
            <TranslatedText text="Keep your family&apos;s digital world organized with FamilyVault." />
          </h2>

          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-3.5 font-bold text-primary-700 shadow-lg transition-all hover:bg-primary-50"
            >
              <Shield className="h-5 w-5" />
              <TranslatedText text="Create Your Account" />
            </Link>

            <Link
              href="/features"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-8 py-3.5 font-semibold text-white transition-all hover:bg-white/20"
            >
              <TranslatedText text="Explore Features" />
              <ArrowRight className="h-5 w-5" />
            </Link>

            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-8 py-3.5 font-semibold text-white transition-all hover:bg-white/20"
            >
              <Mail className="h-5 w-5" />
              <TranslatedText text="Contact Developer" />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
