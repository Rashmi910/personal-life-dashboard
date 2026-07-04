import React, { createContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export const AuthContext = createContext(null)

function mapAuthError(err) {
  const msg = String(err?.message || '').toLowerCase()
  if (msg.includes('invalid login credentials')) return 'Invalid email or password.'
  if (msg.includes('email not confirmed')) return 'Please verify your email before signing in.'
  if (msg.includes('user already registered')) return 'An account with this email already exists.'
  if (msg.includes('password')) return 'Password does not meet requirements.'
  return 'Authentication failed. Please try again.'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Check if user is logged in on mount
  useEffect(() => {
    let active = true

    const checkAuth = async () => {
      try {
        const {
          data: { session },
          error: err,
        } = await supabase.auth.getSession()
        if (err) throw err
        if (active) setUser(session?.user || null)
      } catch (e) {
        console.error('Auth check failed:', e)
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    checkAuth()

    // Subscribe to auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'SIGNED_OUT') {
        setUser(null)
        return
      }
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setUser(session?.user || null)
      }
    })

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  const signUp = async (email, password) => {
    setError(null)
    try {
      const { data, error: err } = await supabase.auth.signUp({ email, password })
      if (err) throw err

      const hasSession = Boolean(data?.session)
      if (hasSession) setUser(data.session.user)

      return {
        success: true,
        requiresEmailVerification: !hasSession,
      }
    } catch (e) {
      const friendly = mapAuthError(e)
      setError(friendly)
      return { success: false, error: friendly }
    }
  }

  const signIn = async (email, password) => {
    setError(null)
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) throw err
      setUser(data.session?.user || data.user || null)
      return { success: true }
    } catch (e) {
      const friendly = mapAuthError(e)
      setError(friendly)
      return { success: false, error: friendly }
    }
  }

  const signOut = async () => {
    setError(null)
    try {
      const { error: err } = await supabase.auth.signOut()
      if (err) throw err
      setUser(null)
      return { success: true }
    } catch (e) {
      const friendly = 'Sign out failed. Please try again.'
      setError(friendly)
      return { success: false, error: friendly }
    }
  }

  const updateProfile = async ({ full_name }) => {
    setError(null)
    try {
      const normalizedName = String(full_name || '').trim()
      const {
        data: { user: updatedUser },
        error: err,
      } = await supabase.auth.updateUser({
        data: {
          full_name: normalizedName || null,
        },
      })
      if (err) throw err
      setUser(updatedUser || null)
      return { success: true, user: updatedUser || null }
    } catch (e) {
      const friendly = 'Profile update failed. Please try again.'
      setError(friendly)
      return { success: false, error: friendly }
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, signUp, signIn, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

