
import type { Metadata } from 'next'
import CookiePreferences from './CookiePreferences'

export const metadata: Metadata = {
  title: 'Cookie Preferences',
  description:
    'Manage your cookie preferences and learn how FamilyVault uses cookies and local storage.',
}

export default function CookiesPage() {
  return <CookiePreferences />
}
