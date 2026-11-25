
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
} from 'lucide-react'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export default function FamilyVaultAssistant() {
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

  const messagesEndRef = useRef<HTMLDivElement>(null)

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
  messages: [
    ...messages
      .filter((item) => item.id !== 'welcome')
      .slice(-9)
      .map((item) => ({
        role: item.role,
        content: item.content,
      })),
    {
      role: 'user',
      content: message,
    },
  ],
}),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Unable to contact the assistant.'
        )
      }

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: data.reply,
        },
      ])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {isOpen && (
        <section
          aria-label="FamilyVault Assistant chat"
          className="
            fixed bottom-24 right-4 z-[100]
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
                  FamilyVault Assistant
                </h2>
                <p className="text-xs text-white/80">
                  Here to help you
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close assistant"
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
                  Thinking...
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
              {error}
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
              placeholder="Ask about FamilyVault..."
              maxLength={1200}
              disabled={loading}
              aria-label="Your message"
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
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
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
            AI-generated guidance · Avoid sharing sensitive information
          </div>
        </section>
      )}

      {/* Floating assistant button */}
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={
          isOpen ? 'Close FamilyVault Assistant' : 'Open FamilyVault Assistant'
        }
        aria-expanded={isOpen}
        className="
          fixed bottom-5 right-5 z-[100]
          flex h-14 w-14 items-center justify-center
          rounded-full bg-primary-600 text-white
          shadow-lg shadow-primary-600/30
          transition duration-200
          hover:scale-105 hover:bg-primary-700
          focus-visible:outline-none
          focus-visible:ring-4
          focus-visible:ring-primary-500/30
        "
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <MessageCircle className="h-6 w-6" />
        )}
      </button>
    </>
  )
}
