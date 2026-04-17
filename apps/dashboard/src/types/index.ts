/**
 * MailSetu Frontend Types
 * Single source of truth for all data structures
 * Shared between components, hooks, and API layer
 */

// ============================================
// AUTH TYPES
// ============================================

export interface SignupRequest {
  email: string
  password: string
  name: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface User {
  id: string
  email: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  user: User
  token: string
}

// ============================================
// ORGANIZATION TYPES
// ============================================

export interface Organization {
  id: string
  name: string
  slug: string
  ownerId: string
  createdAt: string
  updatedAt: string
}

// ============================================
// API KEY TYPES
// ============================================

export interface ApiKey {
  id: string
  orgId: string
  name: string
  key: string // masked except last 4 chars in responses
  lastUsed?: string
  createdAt: string
  expiresAt?: string
}

export interface CreateApiKeyRequest {
  name: string
}

export interface CreateApiKeyResponse {
  apiKey: ApiKey
  fullKey: string // shown only once on creation
}

// ============================================
// DOMAIN TYPES
// ============================================

export interface Domain {
  id: string
  orgId: string
  domain: string
  verified: boolean
  verificationToken?: string
  dnsRecords: DnsRecord[]
  createdAt: string
  updatedAt: string
}

export interface DnsRecord {
  type: 'CNAME' | 'TXT'
  name: string
  value: string
  verified: boolean
}

export interface AddDomainRequest {
  domain: string
}

export interface VerifyDomainRequest {
  domainId: string
}

// ============================================
// EMAIL LOG TYPES
// ============================================

export type EmailStatus = 'pending' | 'sent' | 'delivered' | 'bounced' | 'failed' | 'opened' | 'clicked'

export interface EmailLog {
  id: string
  orgId: string
  to: string
  from: string
  subject: string
  status: EmailStatus
  statusMessage?: string
  templateId?: string
  customData?: Record<string, any>
  sentAt: string
  deliveredAt?: string
  failedAt?: string
  bounceReason?: string
  createdAt: string
  updatedAt: string
}

export interface SendEmailRequest {
  to: string
  subject: string
  html?: string
  text?: string
  templateId?: string
  templateData?: Record<string, any>
  customData?: Record<string, any>
}

export interface SendEmailResponse {
  messageId: string
  status: EmailStatus
}

// ============================================
// EMAIL TEMPLATE TYPES
// ============================================

export interface EmailTemplate {
  id: string
  orgId: string
  name: string
  subject: string
  htmlContent: string
  textContent?: string
  variables: string[] // e.g., ['name', 'verifyUrl']
  createdAt: string
  updatedAt: string
}

export interface CreateTemplateRequest {
  name: string
  subject: string
  htmlContent: string
  textContent?: string
}

// ============================================
// BILLING & PLAN TYPES
// ============================================

export type PlanType = 'free' | 'starter' | 'growth'

export interface Plan {
  id: PlanType
  name: string
  price: number // in paise (₹499 = 49900)
  currency: 'INR'
  emailsPerMonth: number
  features: string[]
}

export interface Subscription {
  id: string
  orgId: string
  planId: PlanType
  status: 'active' | 'cancelled' | 'past_due'
  currentUsage: number
  emailsQuota: number
  billingCycleStart: string
  billingCycleEnd: string
  paymentMethod?: string
  createdAt: string
  updatedAt: string
}

export interface BillingData {
  emailsSent: number
  emailsAllowed: number
  percentageUsed: number
  planName: string
  planPrice: number
  nextBillingDate: string
  usage: { date: string; count: number }[]
}

// ============================================
// WEBHOOK TYPES
// ============================================

export interface WebhookEvent {
  id: string
  orgId: string
  type: 'email.sent' | 'email.delivered' | 'email.bounced' | 'email.opened' | 'email.clicked'
  data: {
    messageId: string
    email: string
    timestamp: string
    [key: string]: any
  }
  createdAt: string
}

export interface WebhookEndpoint {
  id: string
  orgId: string
  url: string
  events: string[]
  active: boolean
  secret: string
  lastDeliveryStatus?: 'success' | 'failed'
  lastDeliveryAt?: string
  createdAt: string
}

export interface CreateWebhookRequest {
  url: string
  events: string[]
}

// ============================================
// API RESPONSE WRAPPER
// ============================================

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T = any> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// ============================================
// PAGINATION TYPES
// ============================================

export interface PaginationParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// ============================================
// ERROR TYPES
// ============================================

export interface ApiError {
  statusCode: number
  message: string
  error?: string
  details?: Record<string, any>
}

export class ApiErrorClass extends Error implements ApiError {
  statusCode: number
  error?: string
  details?: Record<string, any>

  constructor(message: string, statusCode: number = 500, error?: string, details?: Record<string, any>) {
    super(message)
    this.statusCode = statusCode
    this.error = error
    this.details = details
    Object.setPrototypeOf(this, ApiErrorClass.prototype)
  }
}

// ============================================
// UI STATE TYPES
// ============================================

export interface LoadingState {
  isLoading: boolean
  error: string | null
}

export interface FormState<T> {
  values: T
  errors: Partial<Record<keyof T, string>>
  touched: Partial<Record<keyof T, boolean>>
  isSubmitting: boolean
}

// ============================================
// COMMON REQUEST/RESPONSE TYPES
// ============================================

export interface ListResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface SuccessMessage {
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
}
