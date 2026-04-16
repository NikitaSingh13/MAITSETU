'use client'
import { useEffect, useState } from 'react'
import { keys as keysApi } from '@/lib/api'

// API keys page — create, view, and revoke API keys
export default function KeysPage() {
  const [keyList, setKeyList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => { fetchKeys() }, [])

  async function fetchKeys() {
    setLoading(true)
    try {
      const data = await keysApi.list()
      setKeyList(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setCreating(true)
    try {
      const data = await keysApi.create(newKeyName.trim())
      setNewKeyValue(data.key)
      setNewKeyName('')
      fetchKeys()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleRevoke(id: string) {
    if (!confirm('Revoke this API key? Apps using it will stop working immediately.')) return
    try {
      await keysApi.revoke(id)
      setKeyList(prev => prev.map(k => k.id === id ? { ...k, active: false } : k))
    } catch (err: any) {
      setError(err.message)
    }
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-IN', { dateStyle: 'medium' })
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">API Keys</h1>
        <p className="text-sm text-gray-500 mt-1">Use these keys to authenticate your email API calls.</p>
      </div>

      {/* Create key form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Create new key</h2>
        <form onSubmit={handleCreate} className="flex gap-3">
          <input
            type="text"
            value={newKeyName}
            onChange={e => setNewKeyName(e.target.value)}
            placeholder="e.g. Production App"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            required
          />
          <button
            type="submit"
            disabled={creating}
            className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60"
          >
            {creating ? 'Creating...' : 'Create key'}
          </button>
        </form>
      </div>

      {/* New key reveal — shown only once */}
      {newKeyValue && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-green-800 mb-1">API key created — save it now!</p>
              <p className="text-xs text-green-700 mb-2">This key will never be shown again.</p>
              <code className="text-xs font-mono bg-white border border-green-200 px-3 py-2 rounded block break-all">
                {newKeyValue}
              </code>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(newKeyValue)}
              className="text-xs text-green-700 hover:text-green-900 ml-4 shrink-0 underline"
            >
              Copy
            </button>
          </div>
          <button
            onClick={() => setNewKeyValue(null)}
            className="mt-3 text-xs text-green-600 hover:underline"
          >
            I've saved it — dismiss
          </button>
        </div>
      )}

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm">{error}</div>}

      {/* Keys list */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading keys...</div>
        ) : keyList.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">No API keys yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Key</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Last used</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {keyList.map(k => (
                <tr key={k.id} className={`hover:bg-gray-50 ${!k.active ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-medium text-gray-800">{k.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{k.key}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${k.active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {k.active ? 'Active' : 'Revoked'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{k.lastUsed ? formatDate(k.lastUsed) : 'Never'}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(k.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {k.active && (
                      <button
                        onClick={() => handleRevoke(k.id)}
                        className="text-xs text-red-500 hover:text-red-700 hover:underline"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Usage example */}
      <div className="mt-6 bg-gray-900 rounded-xl p-5">
        <p className="text-xs text-gray-400 mb-2">Usage example</p>
        <pre className="text-xs text-green-400 font-mono overflow-x-auto">{`curl -X POST https://api.mailsetu.in/v1/emails \\
  -H "Authorization: Bearer ms_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "from": "noreply@yourapp.com",
    "to": "user@example.com",
    "subject": "Welcome!",
    "html": "<h1>Hello!</h1>"
  }'`}</pre>
      </div>
    </div>
  )
}
