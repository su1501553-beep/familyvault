
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import CookieConsentBanner from '@/components/layout/CookieConsentBanner'

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 pt-16 md:pt-20">
        {children}
      </main>

      <Footer />

      {/* Cookie Consent Popup */}
      <CookieConsentBanner />
    </div>
  )
}
