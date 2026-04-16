'use client'
import { useEffect, useState } from 'react'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface StatusData {
  status: string
  timestamp: string
  services: {
    api: { status: string }
    database: { status: string }
    queue: { status: string; waiting: number; active: number; failed: number }
  }
  metrics: {
    emailsLast24h: number
    deliveredLast24h: number
    failedLast24h: number
    deliveryRate: string
  }
}

// Public status page — shows live health of MailSetu services
export default function StatusPage() {
  const [data, setData] = useState<StatusData | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState('')

  async function fetchStatus() {
    try {
      const res = await fetch(`${API}/status`)
      const json = await res.json()
      setData(json)
      setLastUpdated(new Date().toLocaleTimeString('en-IN'))
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  const allOperational = data?.status === 'operational'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className={`${allOperational ? 'bg-green-600' : 'bg-red-600'} text-white py-12`}>
        <div className="max-w-2xl mx-auto px-6 text-center">
          <div className="text-4xl mb-3">{allOperational ? '✓' : '⚠'}</div>
          <h1 className="text-2xl font-bold mb-1">
            {loading ? 'Checking…' : allOperational ? 'All Systems Operational' : 'Service Disruption'}
          </h1>
          <p className="text-white/80 text-sm">
            MailSetu Status · Updated {lastUpdated || '—'}
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-4">

        {/* Services */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 text-sm font-semibold text-gray-700">Services</div>
          {loading ? (
            <div className="p-5 text-center text-gray-400 text-sm">Loading…</div>
          ) : !data ? (
            <ServiceRow name="API" status="unknown" />
          ) : (
            <>
              <ServiceRow name="API" status={data.services.api.status} />
              <ServiceRow name="Database" status={data.services.database.status} />
              <ServiceRow name="Email Queue"
                status={data.services.queue.status}
                detail={`${data.services.queue.waiting} waiting · ${data.services.queue.active} active · ${data.services.queue.failed} failed`} />
            </>
          )}
        </div>

        {/* 24h metrics */}
        {data && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 text-sm font-semibold text-gray-700">Last 24 hours</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-gray-100">
              <Metric label="Emails sent" value={data.metrics.emailsLast24h.toLocaleString()} />
              <Metric label="Delivered" value={data.metrics.deliveredLast24h.toLocaleString()} />
              <Metric label="Failed" value={data.metrics.failedLast24h.toLocaleString()} />
              <Metric label="Delivery rate" value={data.metrics.deliveryRate}
                highlight={parseInt(data.metrics.deliveryRate) >= 98 ? 'green' : 'red'} />
            </div>
          </div>
        )}

        {/* Incident history */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm font-semibold text-gray-700 mb-3">Incident history</div>
          <div className="text-sm text-gray-400">No incidents in the last 90 days.</div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-400 pb-6">
          <a href="/" className="hover:underline">MailSetu Dashboard</a> ·
          <a href="mailto:support@mailsetu.in" className="ml-2 hover:underline">Report an issue</a>
        </div>
      </div>
    </div>
  )
}

function ServiceRow({ name, status, detail }: { name: string; status: string; detail?: string }) {
  const ok = status === 'operational'
  return (
    <div className="flex items-center justify-between px-5 py-3 border-b border-gray-50 last:border-0">
      <div>
        <span className="text-sm font-medium text-gray-800">{name}</span>
        {detail && <span className="ml-3 text-xs text-gray-400">{detail}</span>}
      </div>
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${ok ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className={`text-xs font-medium capitalize ${ok ? 'text-green-700' : 'text-red-700'}`}>
          {status}
        </span>
      </div>
    </div>
  )
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: 'green' | 'red' }) {
  return (
    <div className="p-4 text-center">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-xl font-bold ${
        highlight === 'green' ? 'text-green-600' : highlight === 'red' ? 'text-red-600' : 'text-gray-900'
      }`}>{value}</div>
    </div>
  )
}
