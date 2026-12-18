
'use client'

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import {
  MessageCircle,
  Send,
  X,
  Sparkles,
  Loader2,
  Bot,
  Mic,
  MicOff,
} from 'lucide-react'
import { useLanguage } from '@/components/providers/LanguageProvider'
interface SpeechRecognitionResultItem {
  transcript: string
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionResultItem
}

interface SpeechRecognitionEvent {
  results: ArrayLike<SpeechRecognitionResult>
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance
}
interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export default function FamilyVaultAssistant({ publicMode = false }: { publicMode?: boolean }) {
  const { translate, language } = useLanguage()
  const welcomeText = translate('Hello! Welcome to FamilyVault Assistant. 👋\n\nI can help you understand file uploads, storage, family sharing, account settings, and other FamilyVault features.\n\nWhat would you like help with?')
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! Welcome to FamilyVault Assistant. 👋\n\nI can help you understand file uploads, storage, family sharing, account settings, and other FamilyVault features.\n\nWhat would you like help with?',
    },
  ])
 const [loading, setLoading] = useState(false)
const [error, setError] = useState('')
const [isListening, setIsListening] = useState(false)
 const [conversationToken, setConversationToken] = useState<string | null>(null)

const messagesEndRef = useRef<HTMLDivElement>(null)
const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

useEffect(() => {
  return () => {
    const recognition = recognitionRef.current

    if (!recognition) return

    recognition.onresult = null
    recognition.onerror = null
    recognition.onend = null

    try {
      recognition.stop()
    } catch {
      // The browser may already have stopped recognition.
    }

    recognitionRef.current = null
  }
}, [])

useEffect(() => {
  setMessages((current) => current.map((message) =>
    message.id === 'welcome' ? { ...message, content: welcomeText } : message
  ))
}, [welcomeText])
function handleMicClick() {
  if (isListening) {
    recognitionRef.current?.stop()
    return
  }

  const speechWindow = window as SpeechRecognitionWindow
  const SpeechRecognitionAPI =
    speechWindow.SpeechRecognition ||
    speechWindow.webkitSpeechRecognition

  if (!SpeechRecognitionAPI) {
    setError('Voice input is not supported by this browser.')
    return
  }

  setError('')

  const recognition = new SpeechRecognitionAPI()

  recognition.lang = language === 'am' ? 'am-ET' : 'en-US'
  recognition.interimResults = false
  recognition.maxAlternatives = 1

  recognition.onresult = (event) => {
    const transcript = event.results[0]?.[0]?.transcript

    if (transcript) {
      setInput((previous) =>
        previous ? `${previous} ${transcript}` : transcript
      )
    }
  }

  recognition.onerror = () => {
    setError('Voice recognition failed. Please try again.')
  }

  recognition.onend = () => {
    setIsListening(false)
  }

  recognitionRef.current = recognition

  try {
    recognition.start()
    setIsListening(true)
  } catch {
    setIsListening(false)
    setError('Unable to start voice recognition.')
  }
}  
useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [messages, loading])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const message = input.trim()

    if (!message || loading) return

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
    }

    setMessages((previous) => [...previous, userMessage])
    setInput('')
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
body: JSON.stringify({
          message,
          ...(conversationToken
            ? { conversationToken }
            : {}),
}),
      })

      let data: unknown

      try {
        data = await response.json()
      } catch {
        setError('The server returned an invalid response.')
        return
      }

      if (!response.ok) {
        if (
          isRecord(data) &&
          data.code === 'INVALID_CONVERSATION'
        ) {
          setConversationToken(null)
        }

        setError('Something went wrong. Please try again.')
        return
      }

      if (!isRecord(data)) {
        setError('The server returned an invalid response.')
        return
      }

      const reply =
        typeof data.reply === 'string'
          ? data.reply.trim()
          : ''
      const nextConversationToken =
        typeof data.conversationToken === 'string'
          ? data.conversationToken.trim()
          : ''

      if (!reply || !nextConversationToken) {
        setError('The server returned an invalid response.')
        return
      }

      setConversationToken(nextConversationToken)
      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: reply,
        },
      ])
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {isOpen && (
        <section
          aria-label={translate('FamilyVault Assistant chat')}
          className="
            fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-[100] md:bottom-24
            flex h-[min(620px,calc(100dvh-8rem))]
            w-[calc(100vw-2rem)] max-w-[400px]
            flex-col overflow-hidden
            rounded-2xl border border-slate-200
            bg-white shadow-2xl shadow-slate-950/20
            dark:border-slate-700 dark:bg-slate-900
          "
        >
          {/* Chat header */}
          <div className="
            flex shrink-0 items-center justify-between
            bg-primary-600 px-4 py-4 text-white
          ">
            <div className="flex items-center gap-3">
              <div className="
                flex h-10 w-10 items-center justify-center
                rounded-xl bg-white/15
              ">
                <Sparkles className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-semibold">
                  {translate('FamilyVault Assistant')}
                </h2>
                <p className="text-xs text-white/80">
                  {translate('Here to help you')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={translate('Close assistant')}
              className="
                rounded-lg p-2 transition
                hover:bg-white/15
                focus-visible:outline-none
                focus-visible:ring-2 focus-visible:ring-white
              "
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div
            className="
              flex-1 space-y-4 overflow-y-auto
              bg-slate-50 p-4
              dark:bg-slate-950
            "
            aria-live="polite"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-2 ${
                  message.role === 'user'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="
                    mt-1 flex h-8 w-8 shrink-0
                    items-center justify-center
                    rounded-full bg-primary-100
                    text-primary-700
                    dark:bg-primary-900/40
                    dark:text-primary-300
                  ">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] whitespace-pre-wrap
                    break-words rounded-2xl px-4 py-3 text-sm
                    leading-6 ${
                      message.role === 'user'
                        ? 'rounded-br-md bg-primary-600 text-white'
                        : 'rounded-bl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2">
                <div className="
                  flex h-8 w-8 items-center justify-center
                  rounded-full bg-primary-100
                  text-primary-700
                  dark:bg-primary-900/40
                  dark:text-primary-300
                ">
                  <Bot className="h-4 w-4" />
                </div>

                <div className="
                  flex items-center gap-2 rounded-2xl
                  border border-slate-200 bg-white px-4 py-3
                  text-sm text-slate-500
                  dark:border-slate-700 dark:bg-slate-800
                  dark:text-slate-300
                ">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {translate('Thinking...')}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error message */}
          {error && (
            <p
              role="alert"
              className="
                border-t border-red-100 bg-red-50
                px-4 py-2 text-xs text-red-700
                dark:border-red-900/40
                dark:bg-red-950/30 dark:text-red-300
              "
            >
              {translate(error)}
            </p>
          )}

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="
              flex shrink-0 items-center gap-2
              border-t border-slate-200 bg-white p-3
              dark:border-slate-700 dark:bg-slate-900
            "
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={translate('Ask about FamilyVault...')}
              maxLength={1200}
              disabled={loading}
              aria-label={translate('Your message')}
              className="
                min-w-0 flex-1 rounded-xl
                border border-slate-200 bg-slate-50
                px-4 py-3 text-sm text-slate-900
                outline-none transition
                placeholder:text-slate-400
                focus:border-primary-500
                focus:ring-2 focus:ring-primary-500/20
                disabled:opacity-60
                dark:border-slate-700
                dark:bg-slate-800 dark:text-white
              "
            />
            <button
              type="button"
              onClick={handleMicClick}
              disabled={loading}
              aria-label={translate(isListening ? 'Stop voice input' : 'Start voice input')}
              title={translate(isListening ? 'Stop listening' : 'Speak your message')}
              className={`
                flex h-11 w-11 shrink-0 items-center justify-center
                rounded-xl transition
                ${
                  isListening
                    ? 'bg-red-100 text-red-600 animate-pulse'
                    : 'bg-slate-100 text-slate-600 hover:bg-green-100 hover:text-green-700'
                }
                disabled:opacity-50
              `}
            >
              {isListening ? (
                <MicOff className="h-5 w-5" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label={translate('Send message')}
              className="
                flex h-11 w-11 shrink-0 items-center
                justify-center rounded-xl
                bg-primary-600 text-white transition
                hover:bg-primary-700
                disabled:cursor-not-allowed
                disabled:opacity-50
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-primary-500
                focus-visible:ring-offset-2
              "
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          </form>

          <div className="
            shrink-0 bg-white pb-2 text-center
            text-[10px] text-slate-400
            dark:bg-slate-900
          ">
            {translate('AI-generated guidance · Avoid sharing sensitive information')}
          </div>
        </section>
      )}
{/* Floating assistant wrapper */}
<div className={`group fixed right-4 z-[100] md:right-5 ${publicMode ? 'bottom-5' : 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5'}`}>

  {/* Greeting tooltip */}
  {!isOpen && (
    <div
      className="
        pointer-events-none absolute bottom-2 right-16
        hidden whitespace-nowrap rounded-xl
        bg-white px-4 py-2 text-sm font-medium
        text-slate-700 shadow-lg ring-1 ring-slate-200
        opacity-0 transition-opacity duration-200
        group-hover:opacity-100
        group-focus-within:opacity-100
        sm:block
      "
    >
      {translate('Hello, how can I help you today?')}
    </div>
  )}

  {/* Green animated ring */}
  {!isOpen && (
    <span className="
      absolute inset-0 rounded-full
      bg-green-400/40 animate-ping
      pointer-events-none
    " />
  )}

  {/* Assistant button */}
  <button
    type="button"
    onClick={() => setIsOpen((previous) => !previous)}
    aria-label={
      translate(isOpen ? 'Close FamilyVault Assistant' : 'Open FamilyVault Assistant')
    }
    aria-expanded={isOpen}
    className="
      relative flex h-14 w-14 items-center justify-center
      rounded-full bg-primary-600 text-white
      shadow-lg shadow-green-500/30
      transition duration-200
      hover:scale-105 hover:bg-primary-700
      focus-visible:outline-none
      focus-visible:ring-4
      focus-visible:ring-green-500/40
    "
  >
    {isOpen ? (
      <X className="h-6 w-6" />
    ) : (
      <MessageCircle className="h-6 w-6" />
    )}

    {!isOpen && (
      <span className="
        absolute right-0 top-0 h-3 w-3
        rounded-full bg-green-400
        ring-2 ring-white animate-pulse
      " />
    )}
  </button>
</div>
    </>
  )
}
