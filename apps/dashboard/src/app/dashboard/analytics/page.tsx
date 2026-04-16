'use client'
import { useEffect, useState } from 'react'
import { keys as keysApi, emailsWithKey } from '@/lib/api'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'

const STATUS_COLORS: Record<string, string> = {
  DELIVERED: '#22c55e', OPENED: '#14b8a6', CLICKED: '#6366f1',
  BOUNCED: '#ef4444', FAILED: '#f97316', QUEUED: '#9ca3af', SENDING: '#3b82f6', COMPLAINED: '#f59e0b'
}

// Advanced analytics — delivery rate trend, open rate, status breakdown
export default function AnalyticsPage() {
  const [emails, setEmails] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const ks = await keysApi.list()
        const active = ks.find((k: any) => k.active)
        if (!active) { setLoading(false); return }
        const api = emailsWithKey(active.key)
        // Fetch up to 200 for richer charts
        const [p1, p2, p3, p4] = await Promise.all([
          api.list(1), api.list(2), api.list(3), api.list(4)
        ])
        setEmails([
          ...(p1.data || []), ...(p2.data || []),
          ...(p3.data || []), ...(p4.data || [])
        ])
      } catch { /* show empty state */ } finally { setLoading(false) }
    }
    load()
  }, [])

  // ── Status breakdown ──────────────────────────────────────
  const statusCounts = emails.reduce((acc: Record<string, number>, e) => {
    acc[e.status] = (acc[e.status] || 0) + 1; return acc
  }, {})
  const pieData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }))

  // ── Daily volume + delivery rate (last 14 days) ───────────
  const today = new Date()
  const dayMap: Record<string, { sent: number; delivered: number; opened: number; bounced: number }> = {}
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i)
    dayMap[d.toISOString().slice(0, 10)] = { sent: 0, delivered: 0, opened: 0, bounced: 0 }
  }
  emails.forEach(e => {
    const day = e.createdAt.slice(0, 10)
    if (!(day in dayMap)) return
    dayMap[day].sent++
    if (e.status === 'DELIVERED' || e.status === 'OPENED' || e.status === 'CLICKED') dayMap[day].delivered++
    if (e.status === 'OPENED' || e.status === 'CLICKED') dayMap[day].opened++
    if (e.status === 'BOUNCED') dayMap[day].bounced++
  })
  const trendData = Object.entries(dayMap).map(([date, v]) => ({
    date: date.slice(5),
    sent: v.sent,
    delivered: v.delivered,
    opened: v.opened,
    bounced: v.bounced,
    deliveryRate: v.sent > 0 ? Math.round((v.delivered / v.sent) * 100) : 0,
    openRate: v.delivered > 0 ? Math.round((v.opened / v.delivered) * 100) : 0
  }))

  // ── Summary metrics ───────────────────────────────────────
  const total = emails.length
  const delivered = statusCounts['DELIVERED'] || 0
  const opened = statusCounts['OPENED'] || 0
  const clicked = statusCounts['CLICKED'] || 0
  const bounced = statusCounts['BOUNCED'] || 0
  const deliveryRate = total > 0 ? Math.round(((delivered + opened + clicked) / total) * 100) : 0
  const openRate = (delivered + opened + clicked) > 0
    ? Math.round(((opened + clicked) / (delivered + opened + clicked)) * 100) : 0
  const bounceRate = total > 0 ? Math.round((bounced / total) * 100) : 0

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Based on your last {total} emails.</p>
      </div>

      {loading ? (
        <div className="text-sm text-gray-400 text-center py-16">Loading analytics…</div>
      ) : total === 0 ? (
        <div className="text-sm text-gray-400 text-center py-16">
          No emails sent yet. Send emails to see analytics here.
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <KpiCard label="Emails Sent" value={total.toLocaleString()} sub="total" color="text-gray-900" />
            <KpiCard label="Delivery Rate" value={`${deliveryRate}%`}
              sub={deliveryRate >= 98 ? 'Excellent' : deliveryRate >= 90 ? 'Good' : 'Needs attention'}
              color={deliveryRate >= 98 ? 'text-green-600' : deliveryRate >= 90 ? 'text-yellow-600' : 'text-red-600'} />
            <KpiCard label="Open Rate" value={`${openRate}%`} sub="of delivered" color="text-teal-600" />
            <KpiCard label="Bounce Rate" value={`${bounceRate}%`}
              sub={bounceRate <= 2 ? 'Healthy' : 'Review list'}
              color={bounceRate <= 2 ? 'text-green-600' : 'text-red-600'} />
          </div>

          {/* Area chart — delivery rate trend */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-1">Delivery Rate (%) — last 14 days</h3>
            <p className="text-xs text-gray-400 mb-4">Target: ≥ 98%</p>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="gradDelivery" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
                <Tooltip formatter={(v: any) => `${v}%`} />
                <Area type="monotone" dataKey="deliveryRate" stroke="#22c55e" fill="url(#gradDelivery)"
                  strokeWidth={2} name="Delivery Rate" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Bar chart — daily send volume */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Daily volume — last 14 days</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={trendData} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="sent" name="Sent" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="delivered" name="Delivered" fill="#22c55e" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="bounced" name="Bounced" fill="#ef4444" radius={[3, 3, 0, 0]} />
                  <Legend iconSize={10} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Pie chart — status breakdown */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Status breakdown</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                    outerRadius={70} innerRadius={35}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.name] || '#9ca3af'} />
                    ))}
                  </Pie>
                  <Legend iconSize={10} />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Open rate trend */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Open Rate (%) — last 14 days</h3>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="gradOpen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
                <Tooltip formatter={(v: any) => `${v}%`} />
                <Area type="monotone" dataKey="openRate" stroke="#14b8a6" fill="url(#gradOpen)"
                  strokeWidth={2} name="Open Rate" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  )
}

function KpiCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${color}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-0.5">{sub}</div>
    </div>
  )
}
