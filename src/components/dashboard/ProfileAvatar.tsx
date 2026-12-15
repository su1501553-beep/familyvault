
'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/components/providers/LanguageProvider'

interface ProfileAvatarProps {
  src?: string | null
  name?: string | null
  size?: number
  className?: string
}

export default function ProfileAvatar({
  src,
  name,
  size = 40,
  className,
}: ProfileAvatarProps) {
  const { translate } = useLanguage()
  const [imageFailed, setImageFailed] = useState(false)

  const imageSrc = src?.trim() || null
  const displayName = name?.trim() || ''

  // Reset the image fallback when the avatar URL changes.
  useEffect(() => {
    setImageFailed(false)
  }, [imageSrc])

  // Generate initials from the user's name.
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || 'U'

  const showImage = Boolean(imageSrc) && !imageFailed

  const avatarSize = Math.max(1, size)

  return (
    <div
      className={cn(
        `
          relative flex shrink-0 items-center justify-center
          overflow-hidden rounded-full
          border-2 border-white
          bg-slate-100 shadow-sm
          dark:border-slate-700 dark:bg-slate-700
        `,
        className
      )}
      style={{
        width: avatarSize,
        height: avatarSize,
      }}
      role="img"
      aria-label={translate('{name} profile picture').replace('{name}', displayName || translate('User'))}
    >
      {showImage && imageSrc ? (
        <Image
          key={imageSrc}
          src={imageSrc}
          alt=""
          fill
          sizes={`${avatarSize}px`}
          className="object-cover object-center"
          unoptimized={imageSrc.startsWith('http')}
          onError={() => setImageFailed(true)}
        />
      ) : displayName ? (
        <span
          className="
            flex h-full w-full items-center justify-center
            select-none font-bold
            text-primary-700
            dark:text-primary-300
          "
          style={{
            fontSize: Math.max(10, Math.round(avatarSize * 0.35)),
          }}
          aria-hidden="true"
        >
          {initials}
        </span>
      ) : (
        <UserRound
          size={Math.round(avatarSize * 0.55)}
          className="text-slate-400 dark:text-slate-300"
          aria-hidden="true"
        />
      )}
    </div>
  )
}
