'use client'

import { useLanguage } from '@/components/providers/LanguageProvider'

export default function RelativeTime({ date }: { date: Date | string }) {
  const { language, translate } = useLanguage()
  const value = date instanceof Date ? date : new Date(date)
  const minutes = Math.max(0, Math.floor((Date.now() - value.getTime()) / 60_000))

  if (minutes < 1) return <>{translate('Just now')}</>
  if (minutes < 60) return <>{translate('{count}m ago').replace('{count}', String(minutes))}</>

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return <>{translate('{count}h ago').replace('{count}', String(hours))}</>

  const days = Math.floor(hours / 24)
  if (days < 7) return <>{translate('{count}d ago').replace('{count}', String(days))}</>

  return <>{value.toLocaleDateString(language === 'am' ? 'am-ET' : 'en-US')}</>
}
