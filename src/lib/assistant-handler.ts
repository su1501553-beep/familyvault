import {
  getAssistantAccess,
  getAssistantSystemPrompt,
  assistantRequestSchema,
  createConversationToken,
  isStrongAssistantTokenSecret,
  isConversationTokenForUser,
  verifyConversationToken,
  type AssistantUser,
  type ConversationMessage,
  type RateLimitResult,
} from '@/lib/assistant-security'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const GROQ_URL =
  'https://api.groq.com/openai/v1/chat/completions'

const groqResponseSchema = z.object({
  choices: z.array(
    z.object({
      message: z.object({
        content: z.string().trim().min(1).max(12000),
      }),
    })
  ).min(1),
})

const MAX_REQUEST_BODY_BYTES = 48 * 1024

async function readRequestBody(
  req: NextRequest
): Promise<
  | { body: unknown }
  | { tooLarge: true }
  | { malformed: true }
> {
  if (!req.body) return { malformed: true }

  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  let cancelStream = false

  try {
    while (true) {
      const { done, value } = await reader.read()

      if (done) break

      totalBytes += value.byteLength

      if (totalBytes > MAX_REQUEST_BODY_BYTES) {
        cancelStream = true
        return { tooLarge: true }
      }

      chunks.push(value)
    }
  } finally {
    if (cancelStream) {
      try {
        await reader.cancel()
      } catch (error) {
        console.error(
          'Failed to cancel oversized assistant request stream:',
          error
        )
      }
    }

    reader.releaseLock()
  }

  try {
    const text = Buffer.concat(chunks, totalBytes)
      .toString('utf8')

    return {
      body: JSON.parse(text),
    }
  } catch {
    return { malformed: true }
  }
}

function requestTooLargeResponse() {
  return NextResponse.json(
    { error: 'The request body is too large.' },
    { status: 413 }
  )
}

export interface AssistantDependencies {
  getMaintenanceResponse: () => Promise<NextResponse | null>
  getCurrentUser: () => Promise<AssistantUser | null>
  getApiKey: () => string | undefined
  getTokenSecret: () => string | undefined
  fetchGroq: (
    url: string,
    init: RequestInit
  ) => Promise<Response>
  getRequestIp: (request: NextRequest) => string | null
  publicRateLimiter: {
    check(key: string): RateLimitResult
  }
  authenticatedRateLimiter: {
    check(key: string): RateLimitResult
  }
  now: () => number
}

function handleError(error: unknown) {
  console.error('FamilyVault Assistant API error:', error)

  return NextResponse.json(
    { error: 'The assistant could not process your request.' },
    { status: 500 }
  )
}

function invalidConversationResponse() {
  return NextResponse.json(
    {
      error: 'The conversation could not be continued. Please start a new conversation.',
      code: 'INVALID_CONVERSATION',
    },
    { status: 400 }
  )
}

function rateLimitResponse(
  retryAfterSeconds: number
) {
  return NextResponse.json(
    {
      error: 'You have reached the assistant request limit. Please try again in a minute.',
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSeconds),
      },
    }
  )
}

export async function handleAssistantRequest(
  req: NextRequest,
  dependencies: AssistantDependencies
) {
  try {
    const maintenance =
      await dependencies.getMaintenanceResponse()

    if (maintenance) return maintenance

    const tokenSecret =
      dependencies.getTokenSecret()

    if (!isStrongAssistantTokenSecret(tokenSecret)) {
      return NextResponse.json(
        { error: 'The assistant is not configured yet.' },
        { status: 503 }
      )
    }

    const apiKey = dependencies.getApiKey()

    if (!apiKey) {
      return NextResponse.json(
        { error: 'The assistant is not configured yet.' },
        { status: 503 }
      )
    }

    const requestBody = await readRequestBody(req)

    if ('tooLarge' in requestBody) {
      return requestTooLargeResponse()
    }

    if ('malformed' in requestBody) {
      return NextResponse.json(
        {
          error: 'Please provide one valid assistant message.',
        },
        { status: 400 }
      )
    }

    const parsed = assistantRequestSchema.safeParse(
      requestBody.body
    )

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Please provide one valid assistant message.',
        },
        { status: 400 }
      )
    }

    const user = await dependencies.getCurrentUser()
    const access = getAssistantAccess(user)
    const userId = user?.id ?? null

    const rateLimitKey =
      access === 'public'
        ? `public:${dependencies.getRequestIp(req) ?? 'unknown'}`
        : `authenticated:${userId}`
    const rateLimitResult =
      access === 'public'
        ? dependencies.publicRateLimiter.check(rateLimitKey)
        : dependencies.authenticatedRateLimiter.check(rateLimitKey)

    if (!rateLimitResult.allowed) {
      return rateLimitResponse(
        rateLimitResult.retryAfterSeconds
      )
    }

    let conversationMessages: ConversationMessage[] = [
      {
        role: 'user',
        content: parsed.data.message,
      },
    ]

    if (parsed.data.conversationToken) {
      const payload = verifyConversationToken(
        parsed.data.conversationToken,
        tokenSecret,
        dependencies.now()
      )

      if (
        !payload ||
        !isConversationTokenForUser(
          payload,
          access,
          userId,
          tokenSecret
        )
      ) {
        return invalidConversationResponse()
      }

      conversationMessages = [
        ...payload.messages,
        {
          role: 'user',
          content: parsed.data.message,
        },
      ]
    }

    const messagesForModel = conversationMessages.slice(-10)
    const response = await dependencies.fetchGroq(
      GROQ_URL,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model:
            process.env.GROQ_MODEL ||
            'openai/gpt-oss-20b',
          messages: [
            {
              role: 'system',
              content: getAssistantSystemPrompt(access),
            },
            ...messagesForModel,
          ],
          temperature: 0.4,
          max_tokens: 600,
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(30000),
      }
    )

    if (response.status === 429) {
      return NextResponse.json(
        {
          error: 'The AI service is temporarily busy. Please try again shortly.',
        },
        { status: 429 }
      )
    }

    if (!response.ok) {
      console.error(
        'Groq API returned status:',
        response.status
      )

      return NextResponse.json(
        {
          error: 'The AI service is temporarily unavailable.',
        },
        { status: 503 }
      )
    }

    const parsedResponse = groqResponseSchema.safeParse(
      await response.json()
    )

    if (!parsedResponse.success) {
      return NextResponse.json(
        { error: 'The assistant returned an empty response.' },
        { status: 502 }
      )
    }

    const reply =
      parsedResponse.data.choices[0].message.content.trim()

    const nextConversationMessages =
      conversationMessages.slice(-10)
    nextConversationMessages.push({
      role: 'assistant',
      content: reply,
    })

    const conversationToken =
      createConversationToken(
        nextConversationMessages.slice(-10),
        access,
        userId,
        tokenSecret,
        dependencies.now()
      )

    return NextResponse.json({
      reply,
      conversationToken,
      access,
    })
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === 'TimeoutError'
    ) {
      return NextResponse.json(
        {
          error: 'The assistant took too long to respond. Please try again.',
        },
        { status: 504 }
      )
    }

    return handleError(error)
  }
}
