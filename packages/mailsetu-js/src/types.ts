// All TypeScript types for the MailSetu SDK

export type EmailStatus =
  | 'queued' | 'sending' | 'delivered'
  | 'opened' | 'clicked' | 'bounced'
  | 'complained' | 'failed'

export interface SendEmailOptions {
  /** Sender address — must be from a verified domain */
  from: string
  /** Recipient(s) — string for single, array for multiple (max 50) */
  to: string | string[]
  /** Email subject line */
  subject?: string
  /** HTML body */
  html?: string
  /** Plain-text body */
  text?: string
  /** ID of a saved template to use instead of inline html/text */
  templateId?: string
  /** Variable values to inject into the template (e.g. { firstName: "Rahul" }) */
  variables?: Record<string, string>
}

export interface SentEmail {
  id: string
  from: string
  to: string[]
  subject: string
  status: EmailStatus
  createdAt: string
}

export interface EmailRecord extends SentEmail {
  messageId: string | null
  sentAt: string | null
  openedAt: string | null
  clickedAt: string | null
  bouncedAt: string | null
  errorMsg: string | null
}

export interface EmailListResponse {
  data: EmailRecord[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export interface Template {
  id: string
  name: string
  subject: string
  html?: string
  text?: string
  variables: string[]
  createdAt: string
  updatedAt: string
}

export interface CreateTemplateOptions {
  name: string
  subject: string
  html?: string
  text?: string
  /** List of variable names your template uses, e.g. ["firstName", "orderId"] */
  variables?: string[]
}

export interface MailSetuConfig {
  /** Your API key (starts with ms_live_) */
  apiKey: string
  /** Override the base URL — useful for self-hosted or testing */
  baseUrl?: string
}

export interface MailSetuError extends Error {
  status: number
  code?: string
}
