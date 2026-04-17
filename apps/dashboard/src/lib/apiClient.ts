/**
 * MailSetu API Client
 * Central hub for all backend communication
 * Handles auth, types, errors, and mocking
 */

import {
  SignupRequest,
  LoginRequest,
  User,
  AuthResponse,
  ApiKey,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  Domain,
  AddDomainRequest,
  VerifyDomainRequest,
  EmailLog,
  SendEmailRequest,
  SendEmailResponse,
  EmailTemplate,
  CreateTemplateRequest,
  Plan,
  Subscription,
  BillingData,
  WebhookEndpoint,
  CreateWebhookRequest,
  ApiError,
  ApiErrorClass,
  PaginationParams,
  PaginatedResponse,
  ListResponse,
} from '@/types'

// ============================================
// CONFIG
// ============================================

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
const API_VERSION = '/v1'
const TOKEN_KEY = 'ms_auth_token'
const ENABLE_MOCK = process.env.NEXT_PUBLIC_MOCK_API === 'true'

// ============================================
// TOKEN MANAGEMENT
// ============================================

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function setToken(token: string): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch (e) {
    console.error('Failed to save token:', e)
  }
}

function clearToken(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch (e) {
    console.error('Failed to clear token:', e)
  }
}

// ============================================
// GENERIC FETCH WRAPPER
// ============================================

interface FetchOptions extends RequestInit {
  mockDelay?: number
}

async function apiFetch<T>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const { mockDelay = 300, ...fetchOptions } = options

  // Build full URL
  const fullUrl = `${API_URL}${API_VERSION}${endpoint}`

  // Setup headers
  const headers = new Headers(fetchOptions.headers || {})
  headers.set('Content-Type', 'application/json')

  // Add auth token if available
  const token = getToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  // Make request
  try {
    const response = await fetch(fullUrl, {
      ...fetchOptions,
      headers,
    })

    // Parse response
    const data = await response.json()

    // Handle errors
    if (!response.ok) {
      throw new ApiErrorClass(
        data.message || data.error || `Request failed with status ${response.status}`,
        response.status,
        data.error,
        data
      )
    }

    return data.data || data
  } catch (error) {
    if (error instanceof ApiErrorClass) {
      throw error
    }
    throw new ApiErrorClass(
      error instanceof Error ? error.message : 'Network error',
      500
    )
  }
}

// ============================================
// MOCK DATA GENERATOR
// ============================================

const mockUser: User = {
  id: 'user_123',
  email: 'dev@example.com',
  name: 'Dev User',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

const mockApiKeys: ApiKey[] = [
  {
    id: 'key_1',
    orgId: 'org_1',
    name: 'Production Key',
    key: 'sk_live_xxxxxxxxxxxx1234',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'key_2',
    orgId: 'org_1',
    name: 'Development Key',
    key: 'sk_test_xxxxxxxxxxxx5678',
    createdAt: new Date().toISOString(),
  },
]

const mockDomains: Domain[] = [
  {
    id: 'domain_1',
    orgId: 'org_1',
    domain: 'mail.example.com',
    verified: true,
    dnsRecords: [
      {
        type: 'CNAME',
        name: 'mail.example.com',
        value: 'bounce.mailsetu.in',
        verified: true,
      },
      {
        type: 'TXT',
        name: 'mail.example.com',
        value: 'v=spf1 include:mailsetu.in ~all',
        verified: true,
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

const mockEmailLogs: EmailLog[] = [
  {
    id: 'email_1',
    orgId: 'org_1',
    to: 'user@example.com',
    from: 'noreply@example.com',
    subject: 'Welcome to our platform',
    status: 'delivered',
    sentAt: new Date(Date.now() - 3600000).toISOString(),
    deliveredAt: new Date(Date.now() - 3500000).toISOString(),
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 3500000).toISOString(),
  },
  {
    id: 'email_2',
    orgId: 'org_1',
    to: 'admin@example.com',
    from: 'noreply@example.com',
    subject: 'Daily Report',
    status: 'sent',
    sentAt: new Date(Date.now() - 1800000).toISOString(),
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    updatedAt: new Date(Date.now() - 1800000).toISOString(),
  },
]

const mockPlans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    currency: 'INR',
    emailsPerMonth: 3000,
    features: ['3,000 emails/month', 'Basic support', '1 domain'],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 49900, // ₹499 in paise
    currency: 'INR',
    emailsPerMonth: 50000,
    features: ['50,000 emails/month', 'Email support', '5 domains', 'API key management'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 149900, // ₹1,499 in paise
    currency: 'INR',
    emailsPerMonth: 250000,
    features: ['250,000 emails/month', 'Priority support', 'Unlimited domains', 'Webhooks', 'Advanced analytics'],
  },
]

// ============================================
// API METHODS
// ============================================

export const api = {
  // --- AUTH ---
  auth: {
    signup: async (payload: SignupRequest): Promise<AuthResponse> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        const token = 'mock_token_' + Date.now()
        setToken(token)
        return { user: mockUser, token }
      }
      const response = await apiFetch<AuthResponse>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      if (response.token) setToken(response.token)
      return response
    },

    login: async (payload: LoginRequest): Promise<AuthResponse> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        const token = 'mock_token_' + Date.now()
        setToken(token)
        return { user: mockUser, token }
      }
      const response = await apiFetch<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      if (response.token) setToken(response.token)
      return response
    },

    logout: (): void => {
      clearToken()
    },

    getMe: async (): Promise<User> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 200))
        return mockUser
      }
      return apiFetch<User>('/auth/me')
    },

    verifyToken: async (): Promise<boolean> => {
      try {
        await api.auth.getMe()
        return true
      } catch {
        clearToken()
        return false
      }
    },
  },

  // --- API KEYS ---
  keys: {
    list: async (): Promise<ApiKey[]> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return mockApiKeys
      }
      const response = await apiFetch<ListResponse<ApiKey>>('/keys')
      return response.items || []
    },

    create: async (payload: CreateApiKeyRequest): Promise<CreateApiKeyResponse> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        const newKey: ApiKey = {
          id: 'key_' + Date.now(),
          orgId: 'org_1',
          name: payload.name,
          key: 'sk_live_' + Math.random().toString(36).slice(2),
          createdAt: new Date().toISOString(),
        }
        return {
          apiKey: newKey,
          fullKey: 'sk_live_' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
        }
      }
      return apiFetch<CreateApiKeyResponse>('/keys', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    },

    revoke: async (keyId: string): Promise<void> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 200))
        return
      }
      await apiFetch(`/keys/${keyId}`, { method: 'DELETE' })
    },
  },

  // --- DOMAINS ---
  domains: {
    list: async (): Promise<Domain[]> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return mockDomains
      }
      const response = await apiFetch<ListResponse<Domain>>('/domains')
      return response.items || []
    },

    add: async (payload: AddDomainRequest): Promise<Domain> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return {
          id: 'domain_' + Date.now(),
          orgId: 'org_1',
          domain: payload.domain,
          verified: false,
          dnsRecords: [
            {
              type: 'CNAME',
              name: payload.domain,
              value: 'bounce.mailsetu.in',
              verified: false,
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      }
      return apiFetch<Domain>('/domains', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    },

    verify: async (payload: VerifyDomainRequest): Promise<Domain> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 500))
        return mockDomains[0]
      }
      return apiFetch<Domain>(`/domains/${payload.domainId}/verify`, {
        method: 'POST',
      })
    },

    delete: async (domainId: string): Promise<void> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 200))
        return
      }
      await apiFetch(`/domains/${domainId}`, { method: 'DELETE' })
    },
  },

  // --- EMAILS ---
  emails: {
    send: async (payload: SendEmailRequest): Promise<SendEmailResponse> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return {
          messageId: 'msg_' + Date.now(),
          status: 'sent',
        }
      }
      return apiFetch<SendEmailResponse>('/emails/send', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    },

    list: async (params?: PaginationParams): Promise<PaginatedResponse<EmailLog>> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return {
          data: mockEmailLogs,
          pagination: {
            page: params?.page || 1,
            limit: params?.limit || 20,
            total: mockEmailLogs.length,
            totalPages: 1,
          },
        }
      }
      const query = new URLSearchParams()
      if (params?.page) query.append('page', params.page.toString())
      if (params?.limit) query.append('limit', params.limit.toString())
      if (params?.sortBy) query.append('sortBy', params.sortBy)
      if (params?.sortOrder) query.append('sortOrder', params.sortOrder)

      return apiFetch<PaginatedResponse<EmailLog>>(
        `/emails?${query.toString()}`
      )
    },

    get: async (emailId: string): Promise<EmailLog> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 200))
        return mockEmailLogs[0]
      }
      return apiFetch<EmailLog>(`/emails/${emailId}`)
    },
  },

  // --- TEMPLATES ---
  templates: {
    list: async (): Promise<EmailTemplate[]> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return [
          {
            id: 'tpl_1',
            orgId: 'org_1',
            name: 'Welcome Email',
            subject: 'Welcome to {{appName}}',
            htmlContent: '<h1>Welcome {{name}}!</h1>',
            variables: ['appName', 'name'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]
      }
      const response = await apiFetch<ListResponse<EmailTemplate>>('/templates')
      return response.items || []
    },

    create: async (payload: CreateTemplateRequest): Promise<EmailTemplate> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return {
          id: 'tpl_' + Date.now(),
          orgId: 'org_1',
          ...payload,
          variables: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      }
      return apiFetch<EmailTemplate>('/templates', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    },

    update: async (templateId: string, payload: Partial<CreateTemplateRequest>): Promise<EmailTemplate> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return mockEmailLogs[0] as any
      }
      return apiFetch<EmailTemplate>(`/templates/${templateId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
    },

    delete: async (templateId: string): Promise<void> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 200))
        return
      }
      await apiFetch(`/templates/${templateId}`, { method: 'DELETE' })
    },
  },

  // --- BILLING ---
  billing: {
    getPlans: async (): Promise<Plan[]> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 200))
        return mockPlans
      }
      return apiFetch<Plan[]>('/billing/plans')
    },

    getSubscription: async (): Promise<Subscription> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return {
          id: 'sub_1',
          orgId: 'org_1',
          planId: 'free',
          status: 'active',
          currentUsage: 1245,
          emailsQuota: 3000,
          billingCycleStart: new Date().toISOString(),
          billingCycleEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      }
      return apiFetch<Subscription>('/billing/subscription')
    },

    getBillingData: async (): Promise<BillingData> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return {
          emailsSent: 1245,
          emailsAllowed: 3000,
          percentageUsed: 41.5,
          planName: 'Free',
          planPrice: 0,
          nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          usage: [
            { date: '2026-04-10', count: 100 },
            { date: '2026-04-11', count: 150 },
            { date: '2026-04-12', count: 200 },
            { date: '2026-04-13', count: 180 },
            { date: '2026-04-14', count: 215 },
          ],
        }
      }
      return apiFetch<BillingData>('/billing/data')
    },

    createCheckout: async (planId: string): Promise<{ checkoutUrl: string }> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return { checkoutUrl: 'https://razorpay.example.com/checkout/mock' }
      }
      return apiFetch<{ checkoutUrl: string }>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planId }),
      })
    },
  },

  // --- WEBHOOKS ---
  webhooks: {
    list: async (): Promise<WebhookEndpoint[]> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return []
      }
      const response = await apiFetch<ListResponse<WebhookEndpoint>>('/webhooks')
      return response.items || []
    },

    create: async (payload: CreateWebhookRequest): Promise<WebhookEndpoint> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 300))
        return {
          id: 'webhook_' + Date.now(),
          orgId: 'org_1',
          ...payload,
          active: true,
          secret: 'whsec_' + Math.random().toString(36).slice(2),
          createdAt: new Date().toISOString(),
        }
      }
      return apiFetch<WebhookEndpoint>('/webhooks', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    },

    delete: async (webhookId: string): Promise<void> => {
      if (ENABLE_MOCK) {
        await new Promise(r => setTimeout(r, 200))
        return
      }
      await apiFetch(`/webhooks/${webhookId}`, { method: 'DELETE' })
    },
  },

  // --- UTILITY ---
  getToken,
  setToken,
  clearToken,
}

// Export for external use
export type { ApiError, ApiErrorClass }
export { API_URL, API_VERSION, TOKEN_KEY, ENABLE_MOCK }
