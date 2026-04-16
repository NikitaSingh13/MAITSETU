'use client'
import { useEffect, useState, useCallback } from 'react'
import { keys as keysApi, emailsWithKey } from '@/lib/api'

const STATUS_COLORS: Record<string, string> = {
  QUEUED:    'bg-gray-100 text-gray-600',
  SENDING:   'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
  OPENED:    'bg-teal-100 text-teal-700',
  CLICKED:   'bg-indigo-100 text-indigo-700',
  BOUNCED:   'bg-red-100 text-red-700',
  COMPLAINED:'bg-orange-100 text-orange-700',
  FAILED:    'bg-red-100 text-red-700',
}

const ALL_STATUSES = ['QUEUED','SENDING','DELIVERED','OPENED','CLICKED','BOUNCED','COMPLAINED','FAILED']

// Email logs page — paginated table with live search and status filter
export default function EmailsPage() {
  const [emails, setEmails] = useState<any[]>([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [inputVal, setInputVal] = useState('')

  // Load first active API key on mount
  useEffect(() => {
    keysApi.list()
      .then((ks: any[]) => {
        const active = ks.find(k => k.active)
        if (active) setApiKey(active.key)
        else setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const fetchEmails = useCallback(async (page: number, q: string, status: string) => {
    if (!apiKey) return
    setLoading(true)
    setError('')
    try {
      const api = emailsWithKey(apiKey)
      const qs = new URLSearchParams({ page: String(page), limit: '50' })
      if (q) qs.set('search', q)
      if (status) qs.set('status', status)
      const data = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/v1/emails?${qs}`,
        { headers: { Authorization: `Bearer ${apiKey}` } }
      ).then(r => r.json())
      setEmails(data.data || [])
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 })
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [apiKey])

  useEffect(() => {
    if (apiKey) fetchEmails(1, search, statusFilter)
  }, [apiKey, search, statusFilter])

  // Debounce the search input
  useEffect(() => {
    const t = setTimeout(() => setSearch(inputVal), 350)
    return () => clearTimeout(t)
  }, [inputVal])

  function formatDate(d: string) {
    return new Date(d).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Email Logs</h1>
          <p className="text-sm text-gray-500 mt-0.5">{pagination.total.toLocaleString()} total</p>
        </div>
        <button onClick={() => fetchEmails(pagination.page, search, statusFilter)}
          className="text-sm text-sky-600 hover:underline">Refresh</button>
      </div>

      {/* Search + filter bar */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1">
          <input
            type="text"
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            placeholder="Search by subject, recipient, or sender…"
            className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <span className="absolute left-3 top-2.5 text-gray-400 text-sm">⌕</span>
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white"
        >
          <option value="">All statuses</option>
          {ALL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {(search || statusFilter) && (
          <button
            onClick={() => { setInputVal(''); setSearch(''); setStatusFilter('') }}
            className="text-sm text-gray-400 hover:text-gray-700 px-2"
          >
            Clear
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm">{error}</div>
      )}
      {!apiKey && !loading && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-3 mb-4 text-sm">
          No active API key. <a href="/dashboard/keys" className="underline font-medium">Create one first.</a>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading…</div>
        ) : emails.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            {search || statusFilter ? 'No emails match your filters.' : 'No emails yet. Send your first email via the API.'}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">From</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">To</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Subject</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {emails.map(email => (
                <tr key={email.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-700">{email.fromAddress}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    {email.toAddresses?.[0]}
                    {email.toAddresses?.length > 1 && (
                      <span className="ml-1 text-gray-400">+{email.toAddresses.length - 1}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-800 max-w-xs truncate">
                    {/* Highlight search term in subject */}
                    {search
                      ? highlightMatch(email.subject, search)
                      : email.subject}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[email.status] || 'bg-gray-100 text-gray-600'}`}>
                      {email.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">{formatDate(email.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-sm text-gray-500">
            Page {pagination.page} of {pagination.pages} ({pagination.total.toLocaleString()} results)
          </span>
          <div className="flex gap-2">
            <button disabled={pagination.page <= 1}
              onClick={() => fetchEmails(pagination.page - 1, search, statusFilter)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50">
              Previous
            </button>
            <button disabled={pagination.page >= pagination.pages}
              onClick={() => fetchEmails(pagination.page + 1, search, statusFilter)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50">
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Wrap matched substring in a yellow highlight span
function highlightMatch(text: string, query: string) {
  if (!query) return text
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return text
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-yellow-100 rounded px-0.5">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  )
}
