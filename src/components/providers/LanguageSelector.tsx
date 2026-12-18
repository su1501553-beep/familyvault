'use client'

import { useLanguage } from './LanguageProvider'

export default function LanguageSelector() {
  const { language, setLanguage, translate } = useLanguage()

  return (
    <label className="block space-y-2">
      <span className="font-medium">
        {translate('Language')}
      </span>
      <span className="block text-sm text-slate-500">
        {translate('Choose your preferred display language.')}
      </span>
      <select
        value={language}
        onChange={(event) =>
          setLanguage(event.target.value as 'en' | 'am')
        }
        className="input-field w-full max-w-sm"
        aria-label={translate('Select language')}
      >
        <option value="en">{translate('English')}</option>
        <option value="am">
          {translate('Amharic')} (አማርኛ)
        </option>
      </select>
    </label>
  )
}
