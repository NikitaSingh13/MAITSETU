'use client'
import { useEffect, useState } from 'react'
import { auth } from '@/lib/api'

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

const PLANS = [
  {
    id: 'FREE',
    name: 'Free',
    price: '₹0',
    period: '/mo',
    emails: '3,000',
    features: ['3,000 emails/month', 'API access', 'Email logs', 'Community support'],
    highlight: false
  },
  {
    id: 'STARTER',
    name: 'Starter',
    price: '₹499',
    amount: 49900,
    period: '/mo',
    emails: '50,000',
    features: ['50,000 emails/month', 'API access', 'Advanced analytics', 'Email templates', 'Priority support', 'GST invoice'],
    highlight: true
  },
  {
    id: 'GROWTH',
    name: 'Growth',
    price: '₹1,499',
    amount: 149900,
    period: '/mo',
    emails: '2,50,000',
    features: ['2,50,000 emails/month', 'Everything in Starter', 'Organizations/Teams', 'Dedicated support', 'Custom DMARC'],
    highlight: false
  }
]

// Dynamically load Razorpay checkout.js (client-side only)
function loadRazorpay(): Promise<boolean> {
  return new Promise(resolve => {
    if ((window as any).Razorpay) { resolve(true); return }
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

// Billing page — plan selector + Razorpay checkout + payment history
export default function BillingPage() {
  const [user, setUser] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [upgrading, setUpgrading] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    Promise.all([
      auth.me().then(setUser),
      apiFetch('/v1/billing/history').then(setHistory).catch(() => {})
    ]).finally(() => setLoading(false))
  }, [])

  async function handleUpgrade(plan: typeof PLANS[number]) {
    if (!plan.amount) return
    setError(''); setSuccess(''); setUpgrading(plan.id)
    try {
      const loaded = await loadRazorpay()
      if (!loaded) throw new Error('Could not load Razorpay checkout. Check your internet connection.')

      // Create order on our server
      const order = await apiFetch('/v1/billing/order', {
        method: 'POST', body: JSON.stringify({ plan: plan.id })
      })

      // Open Razorpay checkout modal
      const rzp = new (window as any).Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'MailSetu',
        description: `${plan.name} Plan — ${plan.emails} emails/month`,
        order_id: order.orderId,
        prefill: { email: order.user?.email, name: order.user?.name },
        notes: { plan: plan.id },
        theme: { color: '#0ea5e9' },
        handler: async function (response: any) {
          // Verify payment signature on our server
          try {
            const result = await apiFetch('/v1/billing/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            })
            setSuccess(`Your plan has been upgraded to ${result.plan}!`)
            // Refresh user data to reflect new plan
            auth.me().then(setUser)
            apiFetch('/v1/billing/history').then(setHistory).catch(() => {})
          } catch (e: any) {
            setError(e.message)
          }
        },
        modal: { ondismiss: () => setUpgrading(null) }
      })
      rzp.open()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setUpgrading(null)
    }
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-IN', { dateStyle: 'medium' })
  }

  if (loading) return null

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
        <p className="text-sm text-gray-500 mt-1">
          Current plan: <strong className="text-gray-800">{user?.plan}</strong> · Pay via UPI, cards, or net banking · GST invoice included
        </p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-5 text-sm">{error}</div>}
      {success && <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl px-4 py-3 mb-5 text-sm font-medium">{success}</div>}

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {PLANS.map(plan => {
          const isCurrent = user?.plan === plan.id
          return (
            <div key={plan.id}
              className={`rounded-xl border p-6 flex flex-col relative ${
                plan.highlight ? 'border-sky-500 shadow-md' : 'border-gray-200'
              } bg-white`}>
              {plan.highlight && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-xs font-bold text-sky-700 bg-sky-100 px-3 py-0.5 rounded-full border border-sky-200">
                  Most popular
                </span>
              )}
              <div className="font-semibold text-gray-800 mb-1">{plan.name}</div>
              <div className="flex items-end gap-1 mb-1">
                <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                <span className="text-gray-400 text-sm mb-0.5">{plan.period}</span>
              </div>
              <div className="text-xs text-gray-500 mb-4">{plan.emails} emails/month</div>
              <ul className="space-y-1.5 flex-1 mb-5">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="text-green-500 mt-0.5 shrink-0">✓</span>{f}
                  </li>
                ))}
              </ul>
              <button
                disabled={isCurrent || !!upgrading}
                onClick={() => !isCurrent && handleUpgrade(plan)}
                className={`w-full py-2.5 rounded-lg text-sm font-medium transition ${
                  isCurrent
                    ? 'bg-gray-100 text-gray-400 cursor-default'
                    : plan.highlight
                    ? 'bg-sky-600 hover:bg-sky-700 text-white shadow-sm'
                    : 'border border-gray-300 hover:bg-gray-50 text-gray-700'
                } disabled:opacity-60`}>
                {isCurrent ? 'Current plan' : upgrading === plan.id ? 'Opening checkout…' : `Upgrade to ${plan.name}`}
              </button>
            </div>
          )
        })}
      </div>

      {/* Comparison */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Why MailSetu vs competitors?</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 pr-4 font-medium text-gray-500 w-40">Feature</th>
                <th className="text-center py-2 px-3 font-bold text-sky-700">MailSetu ₹499</th>
                <th className="text-center py-2 px-3 text-gray-400 font-medium">Resend $20</th>
                <th className="text-center py-2 px-3 text-gray-400 font-medium">SendGrid $19.95</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {[
                ['50K emails/month', '✅', '✅', '✅'],
                ['INR billing', '✅', '❌', '❌'],
                ['UPI / RuPay', '✅', '❌', '❌'],
                ['GST invoice', '✅', '❌', '❌'],
                ['Mumbai servers', '✅', '❌', '❌'],
                ['IST support', '✅', '❌', '❌'],
              ].map(([feature, ...vals]) => (
                <tr key={feature}>
                  <td className="py-2 pr-4 text-gray-700 text-sm">{feature}</td>
                  {vals.map((v, i) => <td key={i} className="py-2 px-3 text-center text-sm">{v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment history */}
      {history.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Payment history</h2>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-3 py-2 font-medium text-gray-500">Date</th>
                <th className="text-left px-3 py-2 font-medium text-gray-500">Plan</th>
                <th className="text-left px-3 py-2 font-medium text-gray-500">Amount</th>
                <th className="text-left px-3 py-2 font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {history.map(p => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 text-gray-600">{formatDate(p.createdAt)}</td>
                  <td className="px-3 py-2.5 text-gray-800 font-medium">{p.plan}</td>
                  <td className="px-3 py-2.5 text-gray-700">₹{(p.amount / 100).toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      p.status === 'PAID' ? 'bg-green-50 text-green-700' :
                      p.status === 'FAILED' ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-500'
                    }`}>{p.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-5">
        Questions? Email <a href="mailto:support@mailsetu.in" className="underline">support@mailsetu.in</a> — IST business hours.
        Payments processed securely by Razorpay.
      </p>
    </div>
  )
}
