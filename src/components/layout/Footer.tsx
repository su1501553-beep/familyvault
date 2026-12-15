import Link from 'next/link'
import Image from 'next/image'
import {
  Mail, Phone, Globe, Send, MessageCircle,
  Shield, Heart, FileText, HelpCircle, Lock
} from 'lucide-react'
import TranslatedText from '@/components/providers/TranslatedText'
import FooterQRCode from './FooterQRCode'
const footerLinks = {
  product: [
    { label: 'Features', href: '/features' },
    { label: 'How It Works', href: '/how-it-works' },
    { label: 'Security', href: '/features#security' },
    { label: 'Family Sharing', href: '/features#sharing' },
  ],
  company: [
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
    { label: 'Help Center', href: '/help' },
    { label: 'FAQ', href: '/faq' },
  ],
  legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'Cookie Preferences', href: '/cookies' },
  ],
}

const contactLinks = [
  {
    icon: Mail,
    label: 'mgewado@gmail.com',
    href: 'mailto:mgewado@gmail.com',
    color: 'text-red-500',
  },
  {
    icon: Send,
    label: 'Telegram',
    href: 'https://t.me/mande96',
    color: 'text-blue-400',
  },
  {
    icon: MessageCircle,
    label: 'WhatsApp',
    href: 'https://wa.me/251989934325',
    color: 'text-green-500',
  },
  {
    icon: Phone,
    label: '+251 989 934 325',
    href: 'tel:+251989934325',
    color: 'text-primary-500',
  },
  {
    icon: Globe,
    label: 'mande25.site.je',
    href: 'https://mande25.site.je',
    color: 'text-navy-500',
  },
]

export default function Footer() {
  return (
    <footer className="bg-slate-900 dark:bg-slate-950 text-slate-300">
      {/* Main Footer */}
      <div className="container-custom py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-5">
            <Link href="/" className="flex items-center gap-3">
              <div className="relative w-10 h-10 bg-white rounded-full overflow-hidden flex-shrink-0">
                <Image
                  src="/images/family-logo.webp"
                  alt="FamilyVault"
                  fill
                  className="object-contain p-1"
                />
              </div>
              <span className="text-xl font-bold text-white"> <TranslatedText text="FamilyVault" /></span>
            </Link>
<p className="text-sm text-slate-400 leading-relaxed max-w-xs">
  <TranslatedText text="A digital storage platform helping families organize, store, and share their important documents, photos, videos, and memories in one secure place." />
</p>
            {/* Contact Links */}
            <div className="space-y-2.5">
              {contactLinks.map(({ icon: Icon, label, href, color }) => (
                <a
                  key={href}
                  href={href}
                  target={href.startsWith('https') ? '_blank' : undefined}
                  rel={href.startsWith('https') ? 'noopener noreferrer' : undefined}
                  className="flex items-center gap-2.5 text-sm text-slate-400 hover:text-white transition-colors group"
                >
                  <Icon className={cn('h-4 w-4 flex-shrink-0', color)} />
                  <span className="group-hover:underline">
                    <TranslatedText text={label} />
                  </span>
                </a>
              ))}
            </div>
            <FooterQRCode />
          </div>

          {/* Product Links */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              <TranslatedText text="Product" />
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.product.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    <TranslatedText text={link.label} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              <TranslatedText text="Company" />
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    <TranslatedText text={link.label} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              <TranslatedText text="Legal" />
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    <TranslatedText text={link.label} />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 p-3 bg-slate-800 rounded-xl">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Shield className="h-3.5 w-3.5 text-green-400 flex-shrink-0" />
                <span><TranslatedText text="Private storage by default" /></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-800">
        <div className="container-custom py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
<p className="text-xs text-slate-500 text-center sm:text-left">
  © {new Date().getFullYear()} FamilyVault.{' '}
  <TranslatedText text="Developed by" />{' '}
  <a
    href="https://mande25.site.je"
    target="_blank"
    rel="noopener noreferrer"
    className="text-slate-400 hover:text-white transition-colors"
  >
    Mandela Gewado
  </a>
  . <TranslatedText text="All rights reserved." />
</p>
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <span><TranslatedText text="Made with" /></span>
            <Heart className="h-3 w-3 text-red-400 fill-red-400" />
            <span><TranslatedText text="for families" /></span>
          </div>
        </div>
      </div>
    </footer>
  )
}

// needed because Footer is a server component importing cn
function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(' ')
}
