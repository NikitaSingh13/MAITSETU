/**
 * Protected Route HOC
 * Wraps pages that require authentication
 * Redirects to login if not authenticated
 */

'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { useAuthContext } from '@/contexts/AuthContext'
import { Spinner } from '@/components'

interface WithAuthOptions {
  requiredRole?: string
}

export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  options: WithAuthOptions = {}
) {
  return function ProtectedComponent(props: P) {
    const router = useRouter()
    const { isAuthenticated, loading } = useAuthContext()

    React.useEffect(() => {
      if (!loading && !isAuthenticated) {
        router.push('/login')
      }
    }, [isAuthenticated, loading, router])

    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <Spinner size="lg" />
        </div>
      )
    }

    if (!isAuthenticated) {
      return null
    }

    return <Component {...props} />
  }
}

export default withAuth
