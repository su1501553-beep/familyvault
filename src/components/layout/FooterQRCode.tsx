'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download } from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'

const FAMILYVAULT_URL = 'https://familyvault-wheat.vercel.app'

export default function FooterQRCode() {
  const [qrCode, setQrCode] = useState('')
  const { translate } = useLanguage()

  useEffect(() => {
    let active = true

    void QRCode.toDataURL(FAMILYVAULT_URL, {
      width: 256,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then((url) => {
      if (active) setQrCode(url)
    }).catch((error: unknown) => {
      console.error('[footer-qr]', error)
    })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="mt-8 flex items-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/70 p-4 sm:max-w-sm">
      <div className="h-24 w-24 shrink-0 rounded-lg bg-white p-2">
        {qrCode ? (
          <img
            src={qrCode}
            alt={translate('QR code linking to the FamilyVault website')}
            className="h-full w-full"
          />
        ) : (
          <div className="h-full w-full animate-pulse rounded bg-slate-200" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-white">
          {translate('Scan to Visit FamilyVault')}
        </h3>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          {translate('Scan this code with your phone to open the FamilyVault website.')}
        </p>
        {qrCode && (
          <a
            href={qrCode}
            download="familyvault-qr.png"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary-300 transition hover:text-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {translate('Download QR as PNG')}
          </a>
        )}
      </div>
    </section>
  )
}
