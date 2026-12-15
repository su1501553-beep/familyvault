
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Code2 } from 'lucide-react'
import TranslatedText from '../providers/TranslatedText'

export default function AboutProfile() {
  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:flex-row sm:p-8">
      {/* Profile photograph */}
      <div className="relative h-36 w-36 flex-shrink-0 overflow-hidden rounded-full border-4 border-primary-500 shadow-lg sm:h-44 sm:w-44">
        <Image
          src="/images/mande-profile.png"
          alt="Mandela Gewado"
          fill
          priority
          sizes="(max-width: 640px) 144px, 176px"
          className="object-cover object-center"
        />
      </div>

      {/* About information */}
      <div className="min-w-0 flex-1 text-center sm:text-left">
        <div className="mb-2 flex items-center justify-center gap-2 text-primary-600 dark:text-primary-400 sm:justify-start">
          <Code2 className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            <TranslatedText text="About the Developer" />
          </span>
        </div>

        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          <TranslatedText text="Mandela Gewado" />
        </h2>

        <p className="mt-1 font-semibold text-primary-600 dark:text-primary-400">
          <TranslatedText text="Full-Stack Developer" />
        </p>

        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
          <TranslatedText text="Building modern, responsive and user-friendly web applications with a focus on clean design, reliable functionality and practical solutions." />
        </p>

        <Link
          href="/about"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
        >
          <TranslatedText text="Learn More" />
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}
