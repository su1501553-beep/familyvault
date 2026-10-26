import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Shield, Globe, Mail, Send, MessageCircle, Phone,
  Heart, Eye, Zap, CheckCircle, Star, Users, BookOpen,
  Lock, ArrowRight, Target, Lightbulb
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn about FamilyVault — the family digital storage platform built by Mandela Gewado.',
}

const values = [
  {
    icon: Lock,
    title: 'Privacy',
    description: 'Give users full control over their personal files. Nothing is shared without explicit permission.',
    color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  },
  {
    icon: Globe,
    title: 'Accessibility',
    description: 'Design a platform that works across supported devices — desktop, tablet, and mobile.',
    color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  },
  {
    icon: Zap,
    title: 'Simplicity',
    description: 'Make file organization and management straightforward with a clean, intuitive interface.',
    color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
  },
  {
    icon: Shield,
    title: 'Reliability',
    description: 'Prioritize dependable storage operations, consistent performance, and recovery procedures.',
    color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  },
  {
    icon: Eye,
    title: 'Transparency',
    description: 'Explain storage policies, limitations, and permissions clearly — no hidden surprises.',
    color: 'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400',
  },
  {
    icon: Star,
    title: 'Continuous Improvement',
    description: 'Improve usability, functionality, and security over time based on real user needs.',
    color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  },
]

const audiences = [
  { icon: Heart, label: 'Families preserving shared memories' },
  { icon: BookOpen, label: 'Individuals organizing personal documents' },
  { icon: Users, label: 'Parents managing permitted family records' },
  { icon: Star, label: 'Students organizing study materials' },
  { icon: Globe, label: 'Households storing photographs and videos' },
  { icon: CheckCircle, label: 'Family members sharing selected files' },
  { icon: Zap, label: 'Users wanting a centralized file-management interface' },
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

const contactLinks = [
  { icon: Mail, label: 'mgewado@gmail.com', href: 'mailto:mgewado@gmail.com', color: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', btnColor: 'hover:bg-red-50 dark:hover:bg-red-900/20' },
  { icon: Send, label: 'Telegram: @mande96', href: 'https://t.me/mande96', color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400', btnColor: 'hover:bg-blue-50 dark:hover:bg-blue-900/20' },
  { icon: MessageCircle, label: 'WhatsApp', href: 'https://wa.me/251989934325', color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400', btnColor: 'hover:bg-green-50 dark:hover:bg-green-900/20' },
  { icon: Phone, label: '+251 989 934 325', href: 'tel:+251989934325', color: 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400', btnColor: 'hover:bg-primary-50 dark:hover:bg-primary-900/20' },
  { icon: Globe, label: 'mande25.site.je', href: 'https://mande25.site.je', color: 'bg-navy-50 dark:bg-navy-900/20 text-navy-700 dark:text-navy-300', btnColor: 'hover:bg-slate-50 dark:hover:bg-slate-700' },
]

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom text-center space-y-5 max-w-3xl mx-auto">
          <div className="badge bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 mx-auto">
            About FamilyVault
          </div>
          <h1 className="heading-xl">
            Built for Families,{' '}
            <span className="text-gradient">Designed for Everyone</span>
          </h1>
          <p className="text-muted text-lg leading-relaxed">
            FamilyVault is a family-oriented digital storage platform designed to help individuals
            and families manage their important digital information in one convenient place.
          </p>
        </div>
      </section>

      {/* About */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom max-w-4xl mx-auto space-y-6">
          <div className="prose prose-slate dark:prose-invert max-w-none">
            <p className="text-lg text-muted leading-relaxed">
              From personal documents and family photographs to videos, music, and other digital
              files, FamilyVault provides tools for organizing, accessing, and selectively sharing
              digital content.
            </p>
            <p className="text-muted leading-relaxed">
              The platform combines personal storage with shared family folders, allowing users to
              maintain privacy while collaborating with authorized family members. FamilyVault aims
              to make digital file management more organized, accessible, and convenient across
              supported devices.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <div className="card border-l-4 border-primary-500 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                  <Target className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Our Mission</h2>
              </div>
              <p className="text-muted leading-relaxed">
                Our mission is to make personal and family digital storage simpler, more organized,
                and accessible — helping people preserve important information and memories while
                maintaining full control over how their files are shared.
              </p>
            </div>
            <div className="card border-l-4 border-navy-500 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-navy-100 dark:bg-navy-900/30 rounded-xl flex items-center justify-center">
                  <Lightbulb className="h-5 w-5 text-navy-700 dark:text-navy-300" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Our Vision</h2>
              </div>
              <p className="text-muted leading-relaxed">
                Our vision is to create a convenient and dependable digital space where families can
                organize their documents and memories, stay connected through shared content, and
                manage their digital lives more effectively.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="heading-lg mb-4">Our Values</h2>
            <p className="text-muted">The principles that guide every decision in building FamilyVault.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {values.map(({ icon: Icon, title, description, color }) => (
              <div key={title} className="card-hover">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
                <p className="text-sm text-muted leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who Can Use It */}
      <section className="section-padding bg-slate-50 dark:bg-slate-800/50">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row gap-12 items-start max-w-5xl mx-auto">
            <div className="flex-1 space-y-5">
              <h2 className="heading-lg">Who Can Use FamilyVault?</h2>
              <p className="text-muted leading-relaxed">
                FamilyVault is designed for anyone who wants a more organized approach to managing
                digital files. Appropriate account permissions, storage capacity, and supported
                file types apply to all users.
              </p>
              <ul className="space-y-3">
                {audiences.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                    <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                    </div>
                    <span className="text-sm">{label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex-1 space-y-4">
              <h2 className="heading-lg">What Makes It Useful?</h2>
              <p className="text-muted text-sm leading-relaxed">
                FamilyVault combines several useful tools in one place, rather than requiring
                multiple separate services for different file types.
              </p>
              <ul className="space-y-2.5">
                {benefits.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Developer */}
      <section className="section-padding bg-white dark:bg-slate-900" id="developer">
        <div className="container-custom max-w-4xl mx-auto">
          <div className="card shadow-lg">
            <div className="flex flex-col md:flex-row gap-8 items-center">
              <div className="flex-shrink-0 text-center">
                <div className="w-32 h-32 bg-gradient-to-br from-primary-400 to-navy-600 rounded-full flex items-center justify-center mx-auto shadow-xl">
                  <span className="text-5xl font-bold text-white">MG</span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">Mandela Gewado</p>
                <p className="text-xs text-muted">Full-Stack Developer</p>
              </div>
              <div className="flex-1 text-center md:text-left space-y-4">
                <div>
                  <h2 className="heading-md">Meet the Developer</h2>
                  <p className="text-primary-600 dark:text-primary-400 font-semibold mt-1">Creator of FamilyVault</p>
                </div>
                <p className="text-muted leading-relaxed text-sm">
                  FamilyVault was created by Mandela Gewado, a developer interested in building
                  practical digital solutions for everyday needs. The project focuses on bringing
                  family file organization, personal storage, and controlled sharing together in a
                  single, user-friendly platform.
                </p>
                <p className="text-muted text-sm">
                  For questions, feedback, technical inquiries, or collaboration, you can contact
                  the developer through the official contact channels listed on this website.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {contactLinks.map(({ icon: Icon, label, href, color }) => (
                    <a
                      key={href}
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700 transition-colors text-slate-700 dark:text-slate-300 hover:border-primary-200 dark:hover:border-primary-800 hover:text-primary-600 dark:hover:text-primary-400`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-medium truncate">{label}</span>
                    </a>
                  ))}
                </div>
                <a
                  href="https://mande25.site.je"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex text-sm py-2.5 px-5"
                >
                  <Globe className="h-4 w-4" />
                  Visit Developer Website
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-padding bg-gradient-to-r from-primary-600 to-navy-700">
        <div className="container-custom text-center space-y-6">
          <p className="text-primary-200 text-sm uppercase tracking-wider font-semibold">Get Started</p>
          <h2 className="text-3xl md:text-4xl font-bold text-white">
            Keep your family's digital world organized with FamilyVault.
          </h2>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition-all shadow-lg"
            >
              <Shield className="h-5 w-5" />
              Create Your Account
            </Link>
            <Link
              href="/features"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-all"
            >
              Explore Features
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-all"
            >
              <Mail className="h-5 w-5" />
              Contact Developer
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
