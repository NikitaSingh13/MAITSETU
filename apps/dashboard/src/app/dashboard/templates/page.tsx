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

const EMPTY = { name: '', subject: '', html: '', text: '', variables: '' }

// Template management page — create, preview, and delete HTML/text templates
export default function TemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [previewVars, setPreviewVars] = useState('')
  const [preview, setPreview] = useState<any>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try { setTemplates(await apiFetch('/v1/templates')) }
    catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSuccess(''); setSaving(true)
    try {
      const vars = form.variables.split(',').map(v => v.trim()).filter(Boolean)
      const body = { name: form.name, subject: form.subject, html: form.html || undefined, text: form.text || undefined, variables: vars }
      if (editId) {
        await apiFetch(`/v1/templates/${editId}`, { method: 'PUT', body: JSON.stringify(body) })
        setSuccess('Template updated')
      } else {
        await apiFetch('/v1/templates', { method: 'POST', body: JSON.stringify(body) })
        setSuccess('Template created')
      }
      setForm(EMPTY); setEditId(null); load()
    } catch (e: any) { setError(e.message) }
    finally { setSaving(false) }
  }

  async function handlePreview(id: string) {
    setError('')
    try {
      const vars: Record<string, string> = {}
      previewVars.split(',').forEach(p => {
        const [k, v] = p.split(':').map(s => s.trim())
        if (k && v) vars[k] = v
      })
      setPreview(await apiFetch(`/v1/templates/${id}/preview`, { method: 'POST', body: JSON.stringify({ variables: vars }) }))
    } catch (e: any) { setError(e.message) }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this template?')) return
    try { await apiFetch(`/v1/templates/${id}`, { method: 'DELETE' }); load() }
    catch (e: any) { setError((e as any).message) }
  }

  function startEdit(t: any) {
    setForm({ name: t.name, subject: t.subject, html: t.html || '', text: t.text || '', variables: t.variables.join(', ') })
    setEditId(t.id); setPreview(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Email Templates</h1>
        <p className="text-sm text-gray-500 mt-1">
          Store reusable templates. Use <code className="bg-gray-100 px-1 rounded text-xs">{`{{variableName}}`}</code> for dynamic values.
        </p>
      </div>

      {/* Create / edit form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">{editId ? 'Edit template' : 'New template'}</h2>
        {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2 mb-4 text-sm">{error}</div>}
        {success && <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-2 mb-4 text-sm">{success}</div>}
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Template name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                required placeholder="e.g. welcome-email"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Subject line</label>
              <input value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                required placeholder="Welcome, {{firstName}}!"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">HTML body</label>
            <textarea value={form.html} onChange={e => setForm(f => ({ ...f, html: e.target.value }))}
              rows={5} placeholder="<h1>Hello {{firstName}}!</h1>"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Plain-text body (optional)</label>
            <textarea value={form.text} onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
              rows={2} placeholder="Hello {{firstName}}!"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Variable names (comma-separated)</label>
            <input value={form.variables} onChange={e => setForm(f => ({ ...f, variables: e.target.value }))}
              placeholder="firstName, orderId, amount"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving}
              className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
              {saving ? 'Saving…' : editId ? 'Update template' : 'Create template'}
            </button>
            {editId && (
              <button type="button" onClick={() => { setForm(EMPTY); setEditId(null) }}
                className="border border-gray-300 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Preview panel */}
      {preview && (
        <div className="bg-white rounded-xl border border-sky-200 p-5 mb-6">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-gray-900 text-sm">Preview</h3>
            <button onClick={() => setPreview(null)} className="text-gray-400 hover:text-gray-600 text-sm">Close</button>
          </div>
          <div className="text-xs text-gray-500 mb-1">Subject:</div>
          <div className="text-sm font-medium text-gray-800 mb-3">{preview.subject}</div>
          {preview.html && (
            <iframe srcDoc={preview.html} className="w-full border border-gray-200 rounded h-60" title="Template preview" />
          )}
        </div>
      )}

      {/* Template list */}
      {loading ? (
        <div className="text-sm text-gray-400 text-center py-8">Loading templates…</div>
      ) : templates.length === 0 ? (
        <div className="text-sm text-gray-400 text-center py-8">No templates yet. Create one above.</div>
      ) : (
        <div className="space-y-3">
          {templates.map(t => (
            <div key={t.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between">
              <div>
                <div className="font-medium text-gray-800 text-sm">{t.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">{t.subject}</div>
                {t.variables.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {t.variables.map((v: string) => (
                      <span key={v} className="text-xs bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded font-mono">{`{{${v}}}`}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-4">
                <div className="flex gap-1">
                  <input value={previewVars} onChange={e => setPreviewVars(e.target.value)}
                    placeholder="key:val, key:val"
                    className="border border-gray-200 rounded px-2 py-1 text-xs w-36 focus:outline-none focus:ring-1 focus:ring-sky-400" />
                  <button onClick={() => handlePreview(t.id)}
                    className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded">Preview</button>
                </div>
                <button onClick={() => startEdit(t)} className="text-xs text-sky-600 hover:underline">Edit</button>
                <button onClick={() => handleDelete(t.id)} className="text-xs text-red-500 hover:text-red-700">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
