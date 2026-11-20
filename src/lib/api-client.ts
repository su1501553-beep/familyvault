
export async function apiRequest<T = unknown>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...options?.headers,
    },
  })

  const responseText = await response.text()

  let data: Record<string, unknown> = {}

  if (responseText.trim()) {
    try {
      data = JSON.parse(responseText)
    } catch {
      throw new Error(
        `Invalid server response (${response.status}).`
      )
    }
  }

  if (!response.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : typeof data.message === 'string'
          ? data.message
          : `Request failed with status ${response.status}.`
    )
  }

  return data as T
}
