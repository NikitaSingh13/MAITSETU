/**
 * Auth Context
 * Global authentication state and methods
 * Wrap your entire app with AuthProvider to use this
 */

'use client'

import React, { createContext, useContext, useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@/types'
import { api } from '@/lib/apiClient'

interface AuthContextType {
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, name: string) => Promise<void>
  logout: () => void
  refetch: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: React.ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Check if user is logged in on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = api.getToken()
        if (!token) {
          setUser(null)
          setLoading(false)
          return
        }

        const currentUser = await api.auth.getMe()
        setUser(currentUser)
      } catch (error) {
        setUser(null)
        api.clearToken()
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true)
    try {
      const response = await api.auth.login({ email, password })
      setUser(response.user)
      router.push('/dashboard')
    } catch (error) {
      setUser(null)
      throw error
    } finally {
      setLoading(false)
    }
  }, [router])

  const signup = useCallback(async (email: string, password: string, name: string) => {
    setLoading(true)
    try {
      const response = await api.auth.signup({ email, password, name })
      setUser(response.user)
      router.push('/dashboard')
    } catch (error) {
      setUser(null)
      throw error
    } finally {
      setLoading(false)
    }
  }, [router])

  const logout = useCallback(() => {
    api.auth.logout()
    api.clearToken()
    setUser(null)
    router.push('/login')
  }, [router])

  const refetch = useCallback(async () => {
    try {
      const currentUser = await api.auth.getMe()
      setUser(currentUser)
    } catch {
      setUser(null)
      api.clearToken()
    }
  }, [])

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    signup,
    logout,
    refetch,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Hook to use auth context
export function useAuthContext() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuthContext must be used within AuthProvider')
  }
  return context
}

export default AuthContext
