'use client'
import { useEffect, useState } from 'react'
import { auth } from '@/lib/api'

const PLAN_LIMITS: Record<string, number> = {
  FREE: 3000,
  STARTER: 50000,
  GROWTH: 250000
}

// Dashboard overview — shows usage stats and quick links
export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    auth.me().then(setUser).catch(() => {})
  }, [])

  if (!user) return null

  const limit = PLAN_LIMITS[user.plan] || 3000
  const used = user.usage?.count || 0
  const pct = Math.min(Math.round((used / limit) * 100), 100)

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back{user.name ? `, ${user.name.split(' ')[0]}` : ''}!
        </h1>
        <p className="text-gray-500 text-sm mt-1">Here's your MailSetu overview for this month.</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <StatCard title="Emails Sent" value={used.toLocaleString()} sub={`of ${limit.toLocaleString()} this month`} />
        <StatCard title="Plan" value={user.plan} sub="Current plan" />
        <StatCard title="Usage" value={`${pct}%`} sub="Monthly quota used" />
      </div>

      {/* Usage bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium text-gray-700">Monthly usage</span>
          <span className="text-gray-500">{used.toLocaleString()} / {limit.toLocaleString()} emails</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-yellow-500' : 'bg-sky-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {pct > 80 && (
          <p className="text-sm text-orange-600 mt-2">
            You've used {pct}% of your monthly quota.{' '}
            <a href="/dashboard/billing" className="underline">Upgrade your plan</a>
          </p>
        )}
      </div>

      {/* Quick start */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Quick start</h2>
        <ol className="space-y-3 text-sm text-gray-600">
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-sky-100 text-sky-700 text-xs font-bold flex items-center justify-center">1</span>
            <span>Add your sending domain in <a href="/dashboard/domains" className="text-sky-600 underline">Domains</a></span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-sky-100 text-sky-700 text-xs font-bold flex items-center justify-center">2</span>
            <span>Create an API key in <a href="/dashboard/keys" className="text-sky-600 underline">API Keys</a></span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-sky-100 text-sky-700 text-xs font-bold flex items-center justify-center">3</span>
            <span>Call the API: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">POST /v1/emails</code></span>
          </li>
        </ol>
      </div>
    </div>
  )
}

// Reusable stat card component
function StatCard({ title, value, sub }: { title: string; value: string; sub: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">{title}</div>
      <div className="text-2xl font-bold text-gray-900 mt-1">{value}</div>
      <div className="text-xs text-gray-400 mt-0.5">{sub}</div>
    </div>
  )
}
