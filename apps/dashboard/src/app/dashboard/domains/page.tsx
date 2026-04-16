'use client'
import { useEffect, useState } from 'react'
import { domains as domainsApi } from '@/lib/api'

// Domain management page — add, verify, and delete domains
export default function DomainsPage() {
  const [domainList, setDomainList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [newDomain, setNewDomain] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => { fetchDomains() }, [])

  async function fetchDomains() {
    setLoading(true)
    try {
      const data = await domainsApi.list()
      setDomainList(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setAdding(true)
    try {
      const domain = await domainsApi.add(newDomain.trim())
      setDomainList(prev => [domain, ...prev])
      setNewDomain('')
      setExpandedId(domain.id)
      setSuccess('Domain added. Add the DNS records below to your registrar.')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setAdding(false)
    }
  }

  async function handleMockVerify(id: string) {
    try {
      await domainsApi.mockVerify(id)
      setDomainList(prev => prev.map(d => d.id === id ? { ...d, status: 'VERIFIED' } : d))
      setSuccess('Domain verified!')
    } catch (err: any) {
      setError(err.message)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this domain?')) return
    try {
      await domainsApi.remove(id)
      setDomainList(prev => prev.filter(d => d.id !== id))
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Domains</h1>
        <p className="text-sm text-gray-500 mt-1">Add domains to send emails from. Each domain requires DNS verification.</p>
      </div>

      {/* Add domain form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Add a domain</h2>
        <form onSubmit={handleAdd} className="flex gap-3">
          <input
            type="text"
            value={newDomain}
            onChange={e => setNewDomain(e.target.value)}
            placeholder="yourapp.com"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            required
          />
          <button
            type="submit"
            disabled={adding}
            className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60"
          >
            {adding ? 'Adding...' : 'Add domain'}
          </button>
        </form>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm">{error}</div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 mb-4 text-sm">{success}</div>}

      {/* Domain list */}
      {loading ? (
        <div className="text-sm text-gray-400 text-center py-8">Loading domains...</div>
      ) : domainList.length === 0 ? (
        <div className="text-sm text-gray-400 text-center py-8">No domains added yet.</div>
      ) : (
        <div className="space-y-3">
          {domainList.map(domain => (
            <div key={domain.id} className="bg-white rounded-xl border border-gray-200">
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${domain.status === 'VERIFIED' ? 'bg-green-500' : 'bg-yellow-400'}`} />
                  <span className="font-medium text-gray-800">{domain.domain}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${domain.status === 'VERIFIED' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                    {domain.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setExpandedId(expandedId === domain.id ? null : domain.id)}
                    className="text-xs text-sky-600 hover:underline"
                  >
                    {expandedId === domain.id ? 'Hide DNS' : 'Show DNS'}
                  </button>
                  {domain.status === 'PENDING' && (
                    <button
                      onClick={() => handleMockVerify(domain.id)}
                      className="text-xs bg-green-50 text-green-700 hover:bg-green-100 px-2 py-1 rounded"
                    >
                      Mock Verify
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(domain.id)}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {/* DNS records panel */}
              {expandedId === domain.id && domain.dnsRecords && (
                <div className="border-t border-gray-100 p-4 bg-gray-50">
                  <p className="text-xs font-medium text-gray-500 mb-3">Add these DNS records to your domain registrar:</p>
                  <div className="space-y-2">
                    {domain.dnsRecords.dkim?.map((rec: any, i: number) => (
                      <DnsRecord key={i} type={rec.type} name={rec.name} value={rec.value} />
                    ))}
                    {domain.dnsRecords.spf && (
                      <DnsRecord type={domain.dnsRecords.spf.type} name={domain.dnsRecords.spf.name} value={domain.dnsRecords.spf.value} />
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// DNS record row with copy buttons
function DnsRecord({ type, name, value }: { type: string; name: string; value: string }) {
  function copy(text: string) {
    navigator.clipboard.writeText(text)
  }
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-3 text-xs font-mono">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-gray-400 font-sans font-medium text-xs">Type:</span>
        <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-sans">{type}</span>
      </div>
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-gray-400 font-sans text-xs">Name:</div>
          <div className="text-gray-700 break-all">{name}</div>
        </div>
        <button onClick={() => copy(name)} className="text-gray-400 hover:text-gray-600 text-xs font-sans shrink-0">copy</button>
      </div>
      <div className="flex items-start gap-2 mt-1">
        <div className="flex-1 min-w-0">
          <div className="text-gray-400 font-sans text-xs">Value:</div>
          <div className="text-gray-700 break-all">{value}</div>
        </div>
        <button onClick={() => copy(value)} className="text-gray-400 hover:text-gray-600 text-xs font-sans shrink-0">copy</button>
      </div>
    </div>
  )
}
