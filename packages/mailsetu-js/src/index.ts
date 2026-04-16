// MailSetu SDK — official Node.js/TypeScript client
import type {
  MailSetuConfig,
  SendEmailOptions,
  SentEmail,
  EmailRecord,
  EmailListResponse,
  Template,
  CreateTemplateOptions,
  MailSetuError
} from './types'

export * from './types'

const DEFAULT_BASE_URL = 'https://api.mailsetu.in'

// Build a MailSetuError with an HTTP status code attached
function makeError(message: string, status: number): MailSetuError {
  const err = new Error(message) as MailSetuError
  err.status = status
  err.name = 'MailSetuError'
  return err
}

/** MailSetu API client — instantiate with your API key */
export class MailSetu {
  private readonly apiKey: string
  private readonly baseUrl: string

  constructor(config: MailSetuConfig | string) {
    if (typeof config === 'string') {
      this.apiKey = config
      this.baseUrl = DEFAULT_BASE_URL
    } else {
      this.apiKey = config.apiKey
      this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL
    }
    if (!this.apiKey) throw new Error('MailSetu API key is required')
  }

  // Internal fetch wrapper — attaches auth header, throws on error
  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${path}`
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        ...(options.headers as Record<string, string>)
      }
    })
    const data = (await res.json()) as T & { error?: string }
    if (!res.ok) {
      throw makeError(
        (data as any).error ?? `Request failed with status ${res.status}`,
        res.status
      )
    }
    return data
  }

  /** emails — send and retrieve emails */
  readonly emails = {
    /** Send a transactional email */
    send: (options: SendEmailOptions): Promise<SentEmail> =>
      this.request<SentEmail>('/v1/emails', {
        method: 'POST',
        body: JSON.stringify(options)
      }),

    /** List sent emails (paginated, with optional search and status filter) */
    list: (params?: {
      page?: number
      limit?: number
      search?: string
      status?: string
    }): Promise<EmailListResponse> => {
      const qs = new URLSearchParams()
      if (params?.page) qs.set('page', String(params.page))
      if (params?.limit) qs.set('limit', String(params.limit))
      if (params?.search) qs.set('search', params.search)
      if (params?.status) qs.set('status', params.status)
      return this.request<EmailListResponse>(`/v1/emails?${qs}`)
    },

    /** Get a single email by ID */
    get: (id: string): Promise<EmailRecord> =>
      this.request<EmailRecord>(`/v1/emails/${id}`)
  }

  /** templates — manage reusable email templates */
  readonly templates = {
    /** Create a new template */
    create: (options: CreateTemplateOptions): Promise<Template> =>
      this.request<Template>('/v1/templates', {
        method: 'POST',
        body: JSON.stringify(options)
      }),

    /** List all templates */
    list: (): Promise<Template[]> =>
      this.request<Template[]>('/v1/templates'),

    /** Get a single template by ID */
    get: (id: string): Promise<Template> =>
      this.request<Template>(`/v1/templates/${id}`),

    /** Update a template */
    update: (id: string, options: Partial<CreateTemplateOptions>): Promise<Template> =>
      this.request<Template>(`/v1/templates/${id}`, {
        method: 'PUT',
        body: JSON.stringify(options)
      }),

    /** Delete a template */
    delete: (id: string): Promise<{ message: string }> =>
      this.request<{ message: string }>(`/v1/templates/${id}`, { method: 'DELETE' })
  }
}

/** Default export — create a MailSetu client */
export default MailSetu
