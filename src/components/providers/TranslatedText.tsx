'use client'

import { useLanguage } from './LanguageProvider'

export default function TranslatedText({
  text,
  id,
  className,
  replacements,
}: {
  text: string
  id?: string
  className?: string
  replacements?: Record<string, string | number>
}) {
  const { translate } = useLanguage()
  const translatedText = Object.entries(replacements ?? {}).reduce(
    (value, [key, replacement]) => value.replaceAll(`{${key}}`, String(replacement)),
    translate(text),
  )

  return id ? <span id={id} className={className}>{translatedText}</span> : <>{translatedText}</>
}
