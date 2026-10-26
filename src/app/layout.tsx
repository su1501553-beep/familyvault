import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/providers/ThemeProvider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  title: {
    default: 'FamilyVault — Your Family\'s Digital Memories, Safely in One Place',
    template: '%s | FamilyVault',
  },
  description:
    'FamilyVault helps you organize, store, and access your important family documents, photographs, videos, music, and other digital files in one convenient place.',
  keywords: ['family storage', 'document storage', 'photo storage', 'family files', 'digital vault', 'family photos', 'secure storage'],
  authors: [{ name: 'Mandela Gewado', url: 'https://mande25.site.je' }],
  creator: 'Mandela Gewado',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://familyvault.app',
    siteName: 'FamilyVault',
    title: 'FamilyVault — Your Family\'s Digital Memories, Safely in One Place',
    description:
      'FamilyVault helps you organize, store, and access your important family documents, photographs, videos, music, and other digital files in one convenient place.',
    images: [
      {
        url: '/images/family-logo.webp',
        width: 1200,
        height: 630,
        alt: 'FamilyVault',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FamilyVault — Your Family\'s Digital Memories, Safely in One Place',
    description: 'Organize, store, and access your family documents, photos, videos and music in one secure place.',
    images: ['/images/family-logo.webp'],
  },
  icons: {
    icon: '/images/family-favicon.webp',
    shortcut: '/images/family-favicon.webp',
    apple: '/images/family-favicon.webp',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
