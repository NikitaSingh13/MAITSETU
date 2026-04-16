// useMailSetu — React hook for sending emails from frontend components
// Usage: const { send, loading, error, data } = useMailSetu('ms_live_xxx')
import { useState, useCallback } from 'react'
import type { SendEmailOptions, SentEmail } from './types'
import { MailSetu } from './index'

export interface UseMailSetuReturn {
  /** Call this to send an email */
  send: (options: SendEmailOptions) => Promise<SentEmail | null>
  /** True while a send request is in flight */
  loading: boolean
  /** Error message if the last send failed, null otherwise */
  error: string | null
  /** The successfully sent email from the last call, null otherwise */
  data: SentEmail | null
  /** Reset error and data to null */
  reset: () => void
}

/**
 * useMailSetu — React hook for sending transactional emails
 *
 * @param apiKey  Your ms_live_xxx API key
 * @param baseUrl Optional API base URL (defaults to https://api.mailsetu.in)
 *
 * @example
 * const { send, loading, error } = useMailSetu(process.env.NEXT_PUBLIC_MAILSETU_KEY)
 *
 * async function handleWelcome() {
 *   await send({
 *     from: 'welcome@yourapp.com',
 *     to: user.email,
 *     subject: 'Welcome!',
 *     html: '<h1>Welcome to YourApp!</h1>'
 *   })
 * }
 */
export function useMailSetu(apiKey: string, baseUrl?: string): UseMailSetuReturn {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<SentEmail | null>(null)

  const send = useCallback(
    async (options: SendEmailOptions): Promise<SentEmail | null> => {
      setLoading(true)
      setError(null)
      try {
        const client = new MailSetu({ apiKey, baseUrl })
        const result = await client.emails.send(options)
        setData(result)
        return result
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to send email'
        setError(msg)
        return null
      } finally {
        setLoading(false)
      }
    },
    [apiKey, baseUrl]
  )

  const reset = useCallback(() => {
    setError(null)
    setData(null)
  }, [])

  return { send, loading, error, data, reset }
}

export default useMailSetu
