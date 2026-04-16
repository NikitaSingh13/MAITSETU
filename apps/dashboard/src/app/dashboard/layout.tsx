'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { auth, clearToken } from '@/lib/api'

// Dashboard layout — sidebar navigation + auth guard
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    // Check auth on mount
    auth.me()
      .then(setUser)
      .catch(() => {
        clearToken()
        router.push('/login')
      })
  }, [router])

  function handleLogout() {
    clearToken()
    router.push('/login')
  }

  const navItems = [
    { href: '/dashboard', label: 'Overview', icon: '▣' },
    { href: '/dashboard/emails', label: 'Email Logs', icon: '✉' },
    { href: '/dashboard/templates', label: 'Templates', icon: '⊞' },
    { href: '/dashboard/domains', label: 'Domains', icon: '◈' },
    { href: '/dashboard/keys', label: 'API Keys', icon: '⚿' },
    { href: '/dashboard/analytics', label: 'Analytics', icon: '▦' },
    { href: '/dashboard/orgs', label: 'Organizations', icon: '◉' },
    { href: '/dashboard/billing', label: 'Billing', icon: '₹' },
  ]

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-5 border-b border-gray-100">
          <div className="font-bold text-lg text-gray-900">MailSetu</div>
          <div className="text-xs text-gray-400 mt-0.5">Email API</div>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-0.5">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                pathname === item.href
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* User + logout */}
        <div className="px-4 py-4 border-t border-gray-100">
          <div className="text-xs text-gray-500 truncate">{user.email}</div>
          <div className="inline-flex items-center mt-1 px-2 py-0.5 rounded text-xs font-medium bg-sky-50 text-sky-700">
            {user.plan}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <button
              onClick={handleLogout}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Sign out
            </button>
            <a href="/status" target="_blank"
              className="text-xs text-gray-400 hover:text-gray-600">
              Status
            </a>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
