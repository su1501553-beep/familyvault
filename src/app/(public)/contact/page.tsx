'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Mail, Phone, Globe, Send, MessageCircle, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { cn } from '../../../lib/utils'
import TranslatedText from '@/components/providers/TranslatedText'
import { useLanguage } from '@/components/providers/LanguageProvider'
const schema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email address'),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(200),
  category: z.string().min(1, 'Please select a category'),
  message: z.string().min(20, 'Message must be at least 20 characters').max(5000),
  consent: z.boolean().refine((v) => v === true, 'You must agree to proceed'),
})

type FormData = z.infer<typeof schema>

const categories = [
  'General Questions',
  'Technical Support',
  'Account Problems',
  'File Upload or Download Problems',
  'Privacy Inquiries',
  'Feedback',
  'Collaboration',
  'Other',
]

const contactCards = [
  {
    icon: Mail,
    title: 'Email',
    value: 'mgewado@gmail.com',
    href: 'mailto:mgewado@gmail.com',
    description: 'Send an email anytime',
    color: 'bg-red-50 dark:bg-red-900/20',
    iconColor: 'text-red-500',
    btnLabel: 'Send Email',
  },
  {
    icon: Send,
    title: 'Telegram',
    value: '@mande96',
    href: 'https://t.me/mande96',
    description: 'Message on Telegram',
    color: 'bg-blue-50 dark:bg-blue-900/20',
    iconColor: 'text-blue-500',
    btnLabel: 'Open Telegram',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp',
    value: '+251 989 934 325',
    href: 'https://wa.me/251989934325',
    description: 'Chat on WhatsApp',
    color: 'bg-green-50 dark:bg-green-900/20',
    iconColor: 'text-green-500',
    btnLabel: 'Open WhatsApp',
  },
  {
    icon: Phone,
    title: 'Phone',
    value: '+251 989 934 325',
    href: 'tel:+251989934325',
    description: 'Call directly',
    color: 'bg-primary-50 dark:bg-primary-900/20',
    iconColor: 'text-primary-600',
    btnLabel: 'Call Now',
  },
  {
    icon: Globe,
    title: 'Website',
    value: 'mande25.site.je',
    href: 'https://mande25.site.je',
    description: 'Visit developer website',
    color: 'bg-navy-50 dark:bg-navy-900/20',
    iconColor: 'text-navy-700 dark:text-navy-300',
    btnLabel: 'Visit Website',
  },
]

export default function ContactPage() {
  const { translate } = useLanguage()
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

 const onSubmit = async (data: FormData) => {
  setStatus('loading')
  setErrorMessage('')

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: data.fullName,
        email: data.email,
        subject: data.subject,
        category: data.category,
        message: data.message,
      }),
    })

    const responseText = await response.text()

    let result: { error?: string; message?: string } = {}

    try {
      result = responseText ? JSON.parse(responseText) : {}
    } catch {
      throw new Error(
        'The server returned an invalid response. Please try again.'
      )
    }

    if (!response.ok) {
      throw new Error(result.error || 'Unable to send your message.')
    }

    setStatus('success')
    reset()
  } catch (error) {
    setStatus('error')
    setErrorMessage(
      error instanceof Error
        ? error.message
        : 'Unable to send your message. Please try again.'
    )
  }
}

  return (
    <>
      <section className="bg-gradient-to-b from-primary-50 to-white dark:from-navy-950 dark:to-slate-900 py-20">
        <div className="container-custom text-center max-w-2xl mx-auto space-y-4">
          <h1 className="heading-xl">
            <TranslatedText text="Get in Touch" />
          </h1>
          <p className="text-muted text-lg">
            <TranslatedText text="Have a question, feedback, or need help? Reach out through any of the contact channels below." />
          </p>
        </div>
      </section>

      <section className="section-padding bg-white dark:bg-slate-900">
        <div className="container-custom">
          <div className="flex flex-col lg:flex-row gap-12">
            {/* Form */}
            <div className="flex-1">
              <div className="card shadow-sm">
                <h2 className="heading-md mb-6">
                  <TranslatedText text="Send a Message" />
                </h2>

                {status === 'success' && (
                  <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-green-800 dark:text-green-300">
                        <TranslatedText text="Message Sent!" />
                      </p>
                      <p className="text-sm text-green-700 dark:text-green-400">
                        <TranslatedText text="Thank you for contacting FamilyVault. Your message has been submitted successfully." />
                      </p>
                    </div>
                  </div>
                )}

                {status === 'error' && (
                  <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-700 dark:text-red-400">
                      <TranslatedText text={errorMessage || 'Please try again or contact us directly.'} />
                    </p>
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        <TranslatedText text="Full Name" /> <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register('fullName')}
                        type="text"
                        placeholder={translate('Your full name')}
                        className={cn('input-field', errors.fullName && 'border-red-400 focus:ring-red-400')}
                      />
              {errors.fullName && (
  <p className="text-xs text-red-500 mt-1">
    <TranslatedText text={errors.fullName.message || ''} />
  </p>
)}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        <TranslatedText text="Email Address" /> <span className="text-red-500">*</span>
                      </label>
                      <input
                        {...register('email')}
                        type="email"
                        placeholder="your@email.com"
                        className={cn('input-field', errors.email && 'border-red-400 focus:ring-red-400')}
                      />
                      {errors.email && (
  <p className="text-xs text-red-500 mt-1">
    <TranslatedText text={errors.email.message || ''} />
  </p>
)}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      <TranslatedText text="Subject" /> <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('subject')}
                      type="text"
                      placeholder={translate('What is your message about?')}
                      className={cn('input-field', errors.subject && 'border-red-400 focus:ring-red-400')}
                    />
                    {errors.subject && (
  <p className="text-xs text-red-500 mt-1">
    <TranslatedText text={errors.subject.message || ''} />
  </p>
)}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      <TranslatedText text="Inquiry Category" /> <span className="text-red-500">*</span>
                    </label>
                    <select
                      {...register('category')}
                      className={cn('input-field', errors.category && 'border-red-400 focus:ring-red-400')}
                    >
                      <option value="">{translate('Select a category')}</option>
{categories.map((c) => (
  <option key={c} value={c}>
    {translate(c)}
  </option>
))}
                    </select>
                   {errors.category && (
  <p className="text-xs text-red-500 mt-1">
    <TranslatedText text={errors.category.message || ''} />
  </p>
)}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      <TranslatedText text="Message" /> <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      {...register('message')}
                      rows={6}
                      placeholder={translate('Write your message here... (minimum 20 characters)')}
                      className={cn('input-field resize-none', errors.message && 'border-red-400 focus:ring-red-400')}
                    />
                    {errors.message && (
  <p className="text-xs text-red-500 mt-1">
    <TranslatedText text={errors.message.message || ''} />
  </p>
)}
                  </div>

                  <div className="flex items-start gap-3">
                    <input
                      {...register('consent')}
                      type="checkbox"
                      id="consent"
                      className="mt-1 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                    />
                    <label htmlFor="consent" className="text-sm text-slate-600 dark:text-slate-400">
                      <TranslatedText text="I agree that my submitted information may be used to respond to my inquiry." />
                    </label>
                  </div>
                 {errors.consent && (
  <p className="text-xs text-red-500">
    <TranslatedText text={errors.consent.message || ''} />
  </p>
)}
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    <a href="/privacy" className="text-primary-600 hover:underline">
                      <TranslatedText text="Privacy Policy" />
                    </a>
                  </p>

                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="btn-primary w-full justify-center"
                  >
                    {status === 'loading' ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> <TranslatedText text="Sending..." /></>
                    ) : (
                      <><Send className="h-4 w-4" /> <TranslatedText text="Send Message" /></>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Contact Cards */}
            <div className="lg:w-80 space-y-4">
              <h2 className="heading-md">
                <TranslatedText text="Direct Contact" />
              </h2>
              <p className="text-muted text-sm">
                <TranslatedText text="Prefer to reach out directly? Use any of the channels below." />
              </p>
              {contactCards.map(({ icon: Icon, title, value, href, description, color, iconColor, btnLabel }) => (
                <div key={href} className={`card ${color} border-0`}>
                  <div className="flex items-center gap-3 mb-2">
                    <Icon className={`h-5 w-5 ${iconColor}`} />
                    <p className="font-semibold text-slate-900 dark:text-white text-sm">
                      <TranslatedText text={title} />
                    </p>
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {value}
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    <TranslatedText text={description} />
                  </p>
                  <a
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    <TranslatedText text={btnLabel} /> →
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
