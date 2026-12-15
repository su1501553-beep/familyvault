
'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Camera, Loader2, Upload } from 'lucide-react'
import ProfileAvatar from '@/components/dashboard/ProfileAvatar'
import { useLanguage } from '@/components/providers/LanguageProvider'

interface AvatarUploadProps {
  name?: string | null
  currentAvatar?: string | null
}

export default function AvatarUpload({
  name,
  currentAvatar,
}: AvatarUploadProps) {
  const { translate } = useLanguage()
  const inputRef = useRef<HTMLInputElement>(null)

  const [preview, setPreview] = useState<string | null>(
    currentAvatar || null
  )
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  const handleSelect = (file?: File) => {
    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (!allowedTypes.includes(file.type)) {
      setError(true)
      setMessage('Please select a JPG, PNG or WebP image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(true)
      setMessage('Image must be smaller than 5 MB.')
      return
    }

    setSelectedFile(file)
    setPreview(URL.createObjectURL(file))
    setError(false)
    setMessage('Preview ready. Save your new profile photo.')
  }

  const uploadAvatar = async () => {
    if (!selectedFile) return

    setLoading(true)
    setError(false)
    setMessage('')

    try {
      const formData = new FormData()
      formData.append('avatar', selectedFile)

      const response = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed.')
      }

      setSelectedFile(null)
      setMessage('Your profile photo was updated successfully.')

      // Refresh server-rendered profile and header information.
      window.location.reload()
    } catch (err) {
      setError(true)
      setMessage(
        err instanceof Error ? err.message : 'Unable to upload image.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800 sm:flex-row">
      <div className="relative">
        {preview ? (
          <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-primary-500">
            <Image
              src={preview}
              alt={name || translate('Profile photo preview')}
              fill
              unoptimized={preview.startsWith('blob:')}
              sizes="112px"
              className="object-cover"
            />
          </div>
        ) : (
          <ProfileAvatar name={name} size={112} />
        )}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={translate('Choose profile photo')}
          className="absolute bottom-0 right-0 rounded-full bg-primary-600 p-2 text-white shadow-lg hover:bg-primary-700"
        >
          <Camera className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 text-center sm:text-left">
        <h3 className="font-semibold text-slate-900 dark:text-white">
          {translate('Profile Photo')}
        </h3>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {translate('Choose a clear photo. JPG, PNG or WebP. Maximum 5 MB.')}
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            handleSelect(event.target.files?.[0])
            event.currentTarget.value = ''
          }}
        />

        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-700"
          >
            <Camera className="h-4 w-4" />
            {translate('Choose Photo')}
          </button>

          <button
            type="button"
            onClick={uploadAvatar}
            disabled={!selectedFile || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {translate(loading ? 'Uploading...' : 'Save Photo')}
          </button>
        </div>

        {message && (
          <p
            role="status"
            className={`mt-3 text-sm ${
              error ? 'text-red-500' : 'text-green-600'
            }`}
          >
            {translate(message)}
          </p>
        )}
      </div>
    </div>
  )
}
