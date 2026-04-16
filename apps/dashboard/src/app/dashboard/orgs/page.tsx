'use client'
import { useEffect, useState } from 'react'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

function getToken() {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem('ms_token') || ''
}

async function apiFetch(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}`, ...(opts.headers as any) }
  })
  const d = await res.json()
  if (!res.ok) throw new Error(d.error || 'Request failed')
  return d
}

const ROLE_COLORS: Record<string, string> = {
  OWNER: 'bg-purple-50 text-purple-700',
  ADMIN: 'bg-sky-50 text-sky-700',
  MEMBER: 'bg-gray-100 text-gray-600'
}

// Organizations page — create orgs, invite members, manage teams
export default function OrgsPage() {
  const [orgs, setOrgs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedOrg, setSelectedOrg] = useState<any>(null)
  const [orgDetail, setOrgDetail] = useState<any>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Create org form
  const [newOrgName, setNewOrgName] = useState('')
  const [creating, setCreating] = useState(false)

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER')
  const [inviting, setInviting] = useState(false)

  useEffect(() => { loadOrgs() }, [])

  async function loadOrgs() {
    setLoading(true)
    try { setOrgs(await apiFetch('/v1/orgs')) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function loadOrgDetail(id: string) {
    try {
      const detail = await apiFetch(`/v1/orgs/${id}`)
      setOrgDetail(detail)
    } catch (e: any) { setError((e as any).message) }
  }

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSuccess(''); setCreating(true)
    try {
      const org = await apiFetch('/v1/orgs', { method: 'POST', body: JSON.stringify({ name: newOrgName }) })
      setOrgs(prev => [org, ...prev]); setNewOrgName(''); setSuccess(`Organization "${org.name}" created!`)
    } catch (e: any) { setError(e.message) }
    finally { setCreating(false) }
  }

  async function handleSelectOrg(org: any) {
    setSelectedOrg(org); setOrgDetail(null); setError(''); setSuccess('')
    await loadOrgDetail(org.id)
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSuccess(''); setInviting(true)
    try {
      await apiFetch(`/v1/orgs/${selectedOrg.id}/invite`, {
        method: 'POST', body: JSON.stringify({ email: inviteEmail, role: inviteRole })
      })
      setSuccess(`Invite sent to ${inviteEmail}!`); setInviteEmail(''); loadOrgDetail(selectedOrg.id)
    } catch (e: any) { setError(e.message) }
    finally { setInviting(false) }
  }

  async function handleRemoveMember(userId: string) {
    if (!confirm('Remove this member?')) return
    try {
      await apiFetch(`/v1/orgs/${selectedOrg.id}/members/${userId}`, { method: 'DELETE' })
      loadOrgDetail(selectedOrg.id)
    } catch (e: any) { setError((e as any).message) }
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Organizations</h1>
        <p className="text-sm text-gray-500 mt-1">Create teams to share API keys and domains across multiple developers.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm">{error}</div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3 mb-4 text-sm">{success}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: org list + create form */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900 text-sm mb-3">Create organization</h2>
            <form onSubmit={handleCreateOrg} className="flex gap-2">
              <input value={newOrgName} onChange={e => setNewOrgName(e.target.value)}
                placeholder="My Startup" required
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
              <button type="submit" disabled={creating}
                className="bg-sky-600 hover:bg-sky-700 text-white px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
                {creating ? '…' : 'Create'}
              </button>
            </form>
          </div>

          {loading ? (
            <div className="text-sm text-gray-400 py-4 text-center">Loading…</div>
          ) : orgs.length === 0 ? (
            <div className="text-sm text-gray-400 py-4 text-center">No organizations yet.</div>
          ) : (
            <div className="space-y-2">
              {orgs.map(org => (
                <button key={org.id} onClick={() => handleSelectOrg(org)}
                  className={`w-full text-left rounded-xl border p-3 transition ${selectedOrg?.id === org.id ? 'border-sky-500 bg-sky-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                  <div className="font-medium text-sm text-gray-800">{org.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {org._count?.members ?? '?'} members · {org._count?.apiKeys ?? '?'} keys
                    <span className={`ml-2 inline-flex px-1.5 py-0.5 rounded text-xs font-medium ${ROLE_COLORS[org.myRole]}`}>
                      {org.myRole}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: org detail */}
        <div className="lg:col-span-2">
          {!selectedOrg ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400 text-sm">
              Select an organization to manage it
            </div>
          ) : (
            <div className="space-y-4">
              {/* Members */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Members of {selectedOrg.name}</h3>
                {!orgDetail ? (
                  <div className="text-sm text-gray-400">Loading…</div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {orgDetail.members?.map((m: any) => (
                      <div key={m.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <div className="text-sm font-medium text-gray-800">
                            {m.user.name || m.user.email}
                          </div>
                          <div className="text-xs text-gray-400">{m.user.email}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[m.role]}`}>
                            {m.joinedAt ? m.role : 'Pending'}
                          </span>
                          {m.role !== 'OWNER' && orgDetail.myRole === 'OWNER' && (
                            <button onClick={() => handleRemoveMember(m.user.id)}
                              className="text-xs text-red-400 hover:text-red-600">Remove</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Invite form (owners + admins only) */}
              {(selectedOrg.myRole === 'OWNER' || selectedOrg.myRole === 'ADMIN') && (
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="font-semibold text-gray-900 mb-3 text-sm">Invite a member</h3>
                  <p className="text-xs text-gray-500 mb-3">They must already have a MailSetu account.</p>
                  <form onSubmit={handleInvite} className="flex gap-2">
                    <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                      type="email" placeholder="dev@theircompany.com" required
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                    <select value={inviteRole} onChange={e => setInviteRole(e.target.value as any)}
                      className="border border-gray-300 rounded-lg px-2 py-2 text-sm bg-white focus:outline-none">
                      <option value="MEMBER">Member</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                    <button type="submit" disabled={inviting}
                      className="bg-sky-600 hover:bg-sky-700 text-white px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
                      {inviting ? '…' : 'Invite'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
