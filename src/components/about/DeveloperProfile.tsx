
'use client'
import TranslatedText from '@/components/providers/TranslatedText'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Code2,
  Mail,
  Send,
  MessageCircle,
  Phone,
  Globe,
} from 'lucide-react'

interface DeveloperProfileProps {
  home?: boolean
}

interface DeveloperData {
  name: string
  avatarUrl: string | null
}

interface DeveloperApiResponse {
  developer?: {
    name?: string | null
    avatarUrl?: string | null
  } | null
  error?: string
}

const contactLinks = [
  {
    icon: Mail,
    label: 'mgewado@gmail.com',
    href: 'mailto:mgewado@gmail.com',
    color:
      'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  },
  {
    icon: Send,
    label: 'Telegram: @mande96',
    href: 'https://t.me/mande96',
    color:
      'bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400',
  },
  {
    icon: MessageCircle,
    label: 'WhatsApp',
    href: 'https://wa.me/251989934325',
    color:
      'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  },
  {
    icon: Phone,
    label: '+251 989 934 325',
    href: 'tel:+251989934325',
    color:
      'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400',
  },
  {
    icon: Globe,
    label: 'mande25.site.je',
    href: 'https://mande25.site.je',
    color:
      'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
  },
]

export default function DeveloperProfile({
  home = false,
}: DeveloperProfileProps) {
  const [developer, setDeveloper] = useState<DeveloperData>({
    name: 'Mandela Gewado',
    avatarUrl: null,
  })

  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadDeveloperProfile() {
      try {
        // Use the API route that already exists in this project.
        const response = await fetch(
          '/api/developer-profile',
          {
            method: 'GET',
            cache: 'no-store',
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
            },
          }
        )

        if (!response.ok) {
          console.warn(
            `[DeveloperProfile] API returned HTTP ${response.status}. Using fallback profile image.`
          )
          return
        }

        const result =
          (await response.json()) as DeveloperApiResponse

        if (!result.developer) {
          console.warn(
            '[DeveloperProfile] No developer profile was returned.'
          )
          return
        }

        setDeveloper({
          name:
            result.developer.name?.trim() ||
            'Mandela Gewado',
          avatarUrl:
            result.developer.avatarUrl || null,
        })

        // Reset the fallback state when a new avatar is received.
        setImageFailed(false)
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return
        }

        console.error(
          '[DeveloperProfile] Failed to load developer profile:',
          error
        )
      }
    }

    loadDeveloperProfile()

    return () => {
      controller.abort()
    }
  }, [])

  // Use the uploaded avatar first, then the existing local image.
  const avatarSrc =
    developer.avatarUrl || '/images/mande-profile.png'

  const showImage = !imageFailed

  return (
    <section
      id={home ? undefined : 'developer'}
      className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800 md:p-10"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 md:flex-row">
        {/* Developer photo */}
        <div className="flex-shrink-0 text-center">
          <div className="relative mx-auto h-48 w-48 overflow-hidden rounded-full border-4 border-primary-500 bg-gradient-to-br from-primary-400 to-navy-600 shadow-xl md:h-56 md:w-56">
            {showImage ? (
              <Image
                src={avatarSrc}
                alt={`${developer.name}, Creator of FamilyVault`}
                fill
                priority={home}
                unoptimized
                sizes="(max-width: 768px) 192px, 224px"
                className="object-cover object-center"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <span className="text-6xl font-bold text-white">
                  MG
                </span>
              </div>
            )}
          </div>

          {!home && (
            <>
              <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                {developer.name}
              </p>

              <p className="text-xs text-muted">
              <TranslatedText text="Full-Stack Developer" />
              </p>
            </>
          )}
        </div>

        {/* Developer information */}
        <div className="flex-1 space-y-4 text-center md:text-left">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
              <Code2 className="h-4 w-4" />
              <TranslatedText text="Meet the Developer" />
            </div>

            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              <TranslatedText text={developer.name} />
            </h2>

            <p className="mt-2 text-lg font-semibold text-primary-600 dark:text-primary-400">
              {home
                ? <TranslatedText text="Creator of FamilyVault" />
                : <TranslatedText text="Full-Stack Developer" />}
            </p>

            {!home && (
              <p className="mt-1 text-sm font-semibold text-primary-600 dark:text-primary-400">
                <TranslatedText text="Creator of FamilyVault" />
              </p>
            )}
          </div>

<p className="leading-7 text-slate-600 dark:text-slate-300">
  <TranslatedText text="I'm a Full-Stack Developer passionate about building useful, modern and user-friendly technology. I created FamilyVault to make storing, organizing and sharing family files easier and more accessible." />
</p>

{/* About page contact information */}
{!home && (
  <>
    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
      <TranslatedText text="For questions, feedback, technical inquiries, or collaboration, you can contact the developer through the official contact channels listed below." />
    </p>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {contactLinks.map(
                  ({ icon: Icon, label, href, color }) => (
                    <a
                      key={href}
                      href={href}
                      target={
                        href.startsWith('http')
                          ? '_blank'
                          : undefined
                      }
                      rel={
                        href.startsWith('http')
                          ? 'noopener noreferrer'
                          : undefined
                      }
                      className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5 text-slate-700 transition-colors hover:border-primary-200 hover:text-primary-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-primary-800 dark:hover:text-primary-400"
                    >
                      <div
                        className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg ${color}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>

                      <span className="truncate text-xs font-medium">
                        <TranslatedText text={label} />
                      </span>
                    </a>
                  )
                )}
              </div>

              <a
                href="https://mande25.site.je"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                <Globe className="h-4 w-4" />
                <TranslatedText text="Visit Developer Website" />
              </a>
            </>
          )}

          {/* Home page link */}
          {home && (
            <Link
              href="/about#developer"
              className="mt-2 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
            >
              <TranslatedText text="Meet the Developer" />
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
