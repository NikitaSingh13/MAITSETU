// API client — all calls to the MailSetu backend go through here
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

// Get the stored JWT token from localStorage
function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('ms_token')
}

// Store JWT token
export function setToken(token: string) {
  localStorage.setItem('ms_token', token)
}

// Remove JWT token on logout
export function clearToken() {
  localStorage.removeItem('ms_token')
}

// Generic fetch wrapper with auth header
async function apiFetch(path: string, options: RequestInit = {}) {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error || `Request failed: ${res.status}`)
  }
  return data
}

// Auth API calls
export const auth = {
  signup: (email: string, password: string, name: string) =>
    apiFetch('/v1/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, name }) }),
  login: (email: string, password: string) =>
    apiFetch('/v1/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => apiFetch('/v1/auth/me'),
}

// API Keys calls (uses JWT)
export const keys = {
  list: () => apiFetch('/v1/keys'),
  create: (name: string) =>
    apiFetch('/v1/keys', { method: 'POST', body: JSON.stringify({ name }) }),
  revoke: (id: string) =>
    apiFetch(`/v1/keys/${id}`, { method: 'DELETE' }),
}

// Domain calls (uses JWT)
export const domains = {
  list: () => apiFetch('/v1/domains'),
  add: (domain: string) =>
    apiFetch('/v1/domains', { method: 'POST', body: JSON.stringify({ domain }) }),
  mockVerify: (id: string) =>
    apiFetch(`/v1/domains/${id}/mock-verify`, { method: 'POST' }),
  verify: (id: string) =>
    apiFetch(`/v1/domains/${id}/verify`, { method: 'POST' }),
  remove: (id: string) =>
    apiFetch(`/v1/domains/${id}`, { method: 'DELETE' }),
}

// Email calls (uses API key — passed as Authorization header)
export function emailsWithKey(apiKey: string) {
  async function keyFetch(path: string, options: RequestInit = {}) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      ...(options.headers as Record<string, string>),
    }
    const res = await fetch(`${API_URL}${path}`, { ...options, headers })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`)
    return data
  }
  return {
    list: (page = 1) => keyFetch(`/v1/emails?page=${page}&limit=50`),
    get: (id: string) => keyFetch(`/v1/emails/${id}`),
    send: (payload: object) => keyFetch('/v1/emails', { method: 'POST', body: JSON.stringify(payload) }),
  }
}

// Dashboard emails list — uses JWT token instead of API key for the dashboard view
export const emails = {
  list: (page = 1) => apiFetch(`/v1/emails?page=${page}&limit=50`),
  get: (id: string) => apiFetch(`/v1/emails/${id}`),
}
