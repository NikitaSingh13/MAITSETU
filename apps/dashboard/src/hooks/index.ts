/**
 * MailSetu Custom React Hooks
 * Reusable hooks for data fetching, auth, and state management
 * Each hook handles loading/error states automatically
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type {
  User,
  ApiKey,
  Domain,
  EmailLog,
  SendEmailRequest,
  SendEmailResponse,
  EmailTemplate,
  CreateTemplateRequest,
  Subscription,
  BillingData,
  Plan,
  WebhookEndpoint,
  CreateWebhookRequest,
  LoginRequest,
  SignupRequest,
  PaginationParams,
  PaginatedResponse,
} from '@/types'
import { api } from '@/lib/apiClient'

// ============================================
// GENERIC API HOOK (foundation for others)
// ============================================

interface UseApiOptions<T> {
  onSuccess?: (data: T) => void
  onError?: (error: Error) => void
  immediate?: boolean // auto-fetch on mount
}

interface UseApiResult<T> {
  data: T | null
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
  reset: () => void
}

export function useApi<T>(
  fetchFn: () => Promise<T>,
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  const { onSuccess, onError, immediate = true } = options
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(immediate)
  const [error, setError] = useState<Error | null>(null)
  const isMounted = useRef(true)

  const execute = useCallback(async () => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const result = await fetchFn()
      if (isMounted.current) {
        setData(result)
        onSuccess?.(result)
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
        onError?.(error)
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [fetchFn, onSuccess, onError])

  useEffect(() => {
    if (immediate) {
      execute()
    }
    return () => {
      isMounted.current = false
    }
  }, [execute, immediate])

  return {
    data,
    loading,
    error,
    refetch: execute,
    reset: () => {
      setData(null)
      setError(null)
      setLoading(false)
    },
  }
}

// ============================================
// AUTH HOOK
// ============================================

interface UseAuthResult {
  user: User | null
  loading: boolean
  error: Error | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, name: string) => Promise<void>
  logout: () => void
  refetch: () => Promise<void>
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const router = useRouter()
  const isMounted = useRef(true)

  // Check if user is logged in on mount
  const checkAuth = useCallback(async () => {
    try {
      const currentUser = await api.auth.getMe()
      if (isMounted.current) {
        setUser(currentUser)
        setError(null)
      }
    } catch (err) {
      if (isMounted.current) {
        setUser(null)
        api.clearToken()
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    checkAuth()
    return () => {
      isMounted.current = false
    }
  }, [checkAuth])

  const login = useCallback(async (email: string, password: string) => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const response = await api.auth.login({ email, password })
      if (isMounted.current) {
        setUser(response.user)
        router.push('/dashboard')
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
        throw error
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [router])

  const signup = useCallback(async (email: string, password: string, name: string) => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const response = await api.auth.signup({ email, password, name })
      if (isMounted.current) {
        setUser(response.user)
        router.push('/dashboard')
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
        throw error
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [router])

  const logout = useCallback(() => {
    api.auth.logout()
    api.clearToken()
    setUser(null)
    setError(null)
    router.push('/login')
  }, [router])

  return {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    login,
    signup,
    logout,
    refetch: checkAuth,
  }
}

// ============================================
// EMAILS HOOK
// ============================================

interface UseEmailsResult {
  emails: EmailLog[]
  loading: boolean
  error: Error | null
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  goToPage: (page: number) => Promise<void>
  setLimit: (limit: number) => Promise<void>
  refetch: () => Promise<void>
}

export function useEmails(initialPage: number = 1, initialLimit: number = 20): UseEmailsResult {
  const [page, setPage] = useState(initialPage)
  const [limit, setLimitState] = useState(initialLimit)
  const [emails, setEmails] = useState<EmailLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })
  const isMounted = useRef(true)

  const fetchEmails = useCallback(async (p: number, l: number) => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const response = await api.emails.list({ page: p, limit: l })
      if (isMounted.current) {
        setEmails(response.data)
        setPagination(response.pagination)
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchEmails(page, limit)
    return () => {
      isMounted.current = false
    }
  }, [page, limit, fetchEmails])

  return {
    emails,
    loading,
    error,
    pagination,
    goToPage: async (newPage: number) => {
      setPage(newPage)
    },
    setLimit: async (newLimit: number) => {
      setLimitState(newLimit)
      setPage(1)
    },
    refetch: () => fetchEmails(page, limit),
  }
}

// ============================================
// DOMAINS HOOK
// ============================================

interface UseDomainsResult {
  domains: Domain[]
  loading: boolean
  error: Error | null
  addDomain: (domain: string) => Promise<Domain>
  verifyDomain: (domainId: string) => Promise<Domain>
  deleteDomain: (domainId: string) => Promise<void>
  refetch: () => Promise<void>
}

export function useDomains(): UseDomainsResult {
  const [domains, setDomains] = useState<Domain[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const isMounted = useRef(true)

  const fetchDomains = useCallback(async () => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const data = await api.domains.list()
      if (isMounted.current) {
        setDomains(data)
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchDomains()
    return () => {
      isMounted.current = false
    }
  }, [fetchDomains])

  const addDomain = useCallback(async (domain: string): Promise<Domain> => {
    const newDomain = await api.domains.add({ domain })
    if (isMounted.current) {
      setDomains(prev => [...prev, newDomain])
    }
    return newDomain
  }, [])

  const verifyDomain = useCallback(async (domainId: string): Promise<Domain> => {
    const verified = await api.domains.verify({ domainId })
    if (isMounted.current) {
      setDomains(prev =>
        prev.map(d => (d.id === domainId ? verified : d))
      )
    }
    return verified
  }, [])

  const deleteDomain = useCallback(async (domainId: string) => {
    await api.domains.delete(domainId)
    if (isMounted.current) {
      setDomains(prev => prev.filter(d => d.id !== domainId))
    }
  }, [])

  return {
    domains,
    loading,
    error,
    addDomain,
    verifyDomain,
    deleteDomain,
    refetch: fetchDomains,
  }
}

// ============================================
// API KEYS HOOK
// ============================================

interface UseKeysResult {
  keys: ApiKey[]
  loading: boolean
  error: Error | null
  createKey: (name: string) => Promise<{ apiKey: ApiKey; fullKey: string }>
  revokeKey: (keyId: string) => Promise<void>
  refetch: () => Promise<void>
}

export function useKeys(): UseKeysResult {
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const isMounted = useRef(true)

  const fetchKeys = useCallback(async () => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const data = await api.keys.list()
      if (isMounted.current) {
        setKeys(data)
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchKeys()
    return () => {
      isMounted.current = false
    }
  }, [fetchKeys])

  const createKey = useCallback(async (name: string) => {
    const response = await api.keys.create({ name })
    if (isMounted.current) {
      setKeys(prev => [...prev, response.apiKey])
    }
    return response
  }, [])

  const revokeKey = useCallback(async (keyId: string) => {
    await api.keys.revoke(keyId)
    if (isMounted.current) {
      setKeys(prev => prev.filter(k => k.id !== keyId))
    }
  }, [])

  return {
    keys,
    loading,
    error,
    createKey,
    revokeKey,
    refetch: fetchKeys,
  }
}

// ============================================
// TEMPLATES HOOK
// ============================================

interface UseTemplatesResult {
  templates: EmailTemplate[]
  loading: boolean
  error: Error | null
  createTemplate: (payload: CreateTemplateRequest) => Promise<EmailTemplate>
  updateTemplate: (templateId: string, payload: Partial<CreateTemplateRequest>) => Promise<EmailTemplate>
  deleteTemplate: (templateId: string) => Promise<void>
  refetch: () => Promise<void>
}

export function useTemplates(): UseTemplatesResult {
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const isMounted = useRef(true)

  const fetchTemplates = useCallback(async () => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const data = await api.templates.list()
      if (isMounted.current) {
        setTemplates(data)
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchTemplates()
    return () => {
      isMounted.current = false
    }
  }, [fetchTemplates])

  const createTemplate = useCallback(async (payload: CreateTemplateRequest): Promise<EmailTemplate> => {
    const newTemplate = await api.templates.create(payload)
    if (isMounted.current) {
      setTemplates(prev => [...prev, newTemplate])
    }
    return newTemplate
  }, [])

  const updateTemplate = useCallback(async (templateId: string, payload: Partial<CreateTemplateRequest>): Promise<EmailTemplate> => {
    const updated = await api.templates.update(templateId, payload)
    if (isMounted.current) {
      setTemplates(prev =>
        prev.map(t => (t.id === templateId ? updated : t))
      )
    }
    return updated
  }, [])

  const deleteTemplate = useCallback(async (templateId: string) => {
    await api.templates.delete(templateId)
    if (isMounted.current) {
      setTemplates(prev => prev.filter(t => t.id !== templateId))
    }
  }, [])

  return {
    templates,
    loading,
    error,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    refetch: fetchTemplates,
  }
}

// ============================================
// BILLING HOOK
// ============================================

interface UseBillingResult {
  plans: Plan[]
  subscription: Subscription | null
  billingData: BillingData | null
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
}

export function useBilling(): UseBillingResult {
  const [plans, setPlans] = useState<Plan[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [billingData, setBillingData] = useState<BillingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const isMounted = useRef(true)

  const fetchBillingData = useCallback(async () => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const [plansData, subData, billingInfo] = await Promise.all([
        api.billing.getPlans(),
        api.billing.getSubscription(),
        api.billing.getBillingData(),
      ])

      if (isMounted.current) {
        setPlans(plansData)
        setSubscription(subData)
        setBillingData(billingInfo)
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchBillingData()
    return () => {
      isMounted.current = false
    }
  }, [fetchBillingData])

  return {
    plans,
    subscription,
    billingData,
    loading,
    error,
    refetch: fetchBillingData,
  }
}

// ============================================
// LOCAL STORAGE HOOK (utility)
// ============================================

interface UseLocalStorageResult<T> {
  value: T | null
  setValue: (value: T | null) => void
  remove: () => void
}

export function useLocalStorage<T>(key: string, defaultValue?: T): UseLocalStorageResult<T> {
  const [value, setValue] = useState<T | null>(() => {
    if (typeof window === 'undefined') return defaultValue || null

    try {
      const stored = localStorage.getItem(key)
      return stored ? JSON.parse(stored) : (defaultValue || null)
    } catch {
      return defaultValue || null
    }
  })

  const updateValue = useCallback((newValue: T | null) => {
    try {
      if (newValue === null) {
        localStorage.removeItem(key)
      } else {
        localStorage.setItem(key, JSON.stringify(newValue))
      }
      setValue(newValue)
    } catch (e) {
      console.error(`Failed to save to localStorage[${key}]:`, e)
    }
  }, [key])

  return {
    value,
    setValue: updateValue,
    remove: () => updateValue(null),
  }
}

// ============================================
// WEBHOOKS HOOK
// ============================================

interface UseWebhooksResult {
  webhooks: WebhookEndpoint[]
  loading: boolean
  error: Error | null
  createWebhook: (payload: CreateWebhookRequest) => Promise<WebhookEndpoint>
  deleteWebhook: (webhookId: string) => Promise<void>
  refetch: () => Promise<void>
}

export function useWebhooks(): UseWebhooksResult {
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const isMounted = useRef(true)

  const fetchWebhooks = useCallback(async () => {
    if (!isMounted.current) return
    setLoading(true)
    setError(null)

    try {
      const data = await api.webhooks.list()
      if (isMounted.current) {
        setWebhooks(data)
      }
    } catch (err) {
      if (isMounted.current) {
        const error = err instanceof Error ? err : new Error(String(err))
        setError(error)
      }
    } finally {
      if (isMounted.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchWebhooks()
    return () => {
      isMounted.current = false
    }
  }, [fetchWebhooks])

  const createWebhook = useCallback(async (payload: CreateWebhookRequest): Promise<WebhookEndpoint> => {
    const newWebhook = await api.webhooks.create(payload)
    if (isMounted.current) {
      setWebhooks(prev => [...prev, newWebhook])
    }
    return newWebhook
  }, [])

  const deleteWebhook = useCallback(async (webhookId: string) => {
    await api.webhooks.delete(webhookId)
    if (isMounted.current) {
      setWebhooks(prev => prev.filter(w => w.id !== webhookId))
    }
  }, [])

  return {
    webhooks,
    loading,
    error,
    createWebhook,
    deleteWebhook,
    refetch: fetchWebhooks,
  }
}
