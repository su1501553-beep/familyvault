import { redirect } from 'next/navigation'
import { isMaintenanceMode } from '@/lib/maintenance'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import CookieConsentBanner from '@/components/layout/CookieConsentBanner'
import GoToTopButton from '@/components/layout/GoToTopButton'
import FamilyVaultAssistant from '@/components/dashboard/FamilyVaultAssistant'

export const dynamic = 'force-dynamic'

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  if (await isMaintenanceMode()) {
    redirect('/maintenance')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 pt-16 md:pt-20">
        {children}
      </main>

      <Footer />

      <CookieConsentBanner />
      <GoToTopButton />
      <FamilyVaultAssistant publicMode />
    </div>
  )
}
