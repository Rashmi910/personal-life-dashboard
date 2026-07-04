import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { C } from '../constants'
import { inp, addBtn } from '../constants'

export default function AuthScreen() {
  const { signIn, signUp, error } = useAuth()
  const [mode, setMode] = useState('login') // 'login' or 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [localError, setLocalError] = useState('')

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLocalError('')

    if (!email || !password || !confirmPassword) {
      setLocalError('All fields are required')
      return
    }

    if (password !== confirmPassword) {
      setLocalError('Passwords do not match')
      return
    }

    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters')
      return
    }

    setLoading(true)
    const result = await signUp(email, password)
    setLoading(false)

    if (!result.success) {
      setLocalError(result.error || 'Sign up failed')
      return
    }

    if (result.requiresEmailVerification) {
      setLocalError('Check your inbox and verify your email, then sign in.')
      setMode('login')
      setPassword('')
      setConfirmPassword('')
    }
  }

  const handleSignIn = async (e) => {
    e.preventDefault()
    setLocalError('')

    if (!email || !password) {
      setLocalError('Email and password are required')
      return
    }

    setLoading(true)
    const result = await signIn(email, password)
    setLoading(false)

    if (!result.success) {
      setLocalError(result.error || 'Sign in failed')
    }
  }

  const handleSubmit = mode === 'login' ? handleSignIn : handleSignUp

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        padding: '20px',
        background: C.bg,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 320,
          background: C.card,
          padding: '32px 24px',
          borderRadius: 20,
          border: `1px solid ${C.border}`,
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 32, fontWeight: 700, color: C.text, marginBottom: 8 }}>🫧</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: C.text }}>Daily Dashboard</div>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>
            {mode === 'login' ? 'Welcome back' : 'Get started'}
          </div>
        </div>

        {/* Error Message */}
        {(localError || error) && (
          <div
            style={{
              background: '#ff6b6b22',
              border: '1px solid #ff6b6b',
              borderRadius: 8,
              padding: '10px 12px',
              marginBottom: 16,
              fontSize: 13,
              color: '#ff6b6b',
            }}
          >
            {localError || error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Email */}
          <div>
            <label style={{ fontSize: 12, color: C.label, fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={inp}
              autoFocus
              disabled={loading}
            />
          </div>

          {/* Password */}
          <div>
            <label style={{ fontSize: 12, color: C.label, fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={inp}
              disabled={loading}
            />
          </div>

          {/* Confirm Password (Signup only) */}
          {mode === 'signup' && (
            <div>
              <label style={{ fontSize: 12, color: C.label, fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                style={inp}
                disabled={loading}
              />
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              ...addBtn,
              opacity: loading ? 0.6 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: 8,
            }}
          >
            {loading ? '...' : mode === 'login' ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        {/* Mode Toggle */}
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <span style={{ fontSize: 13, color: C.muted }}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login')
                setLocalError('')
                setEmail('')
                setPassword('')
                setConfirmPassword('')
              }}
              style={{
                background: 'none',
                border: 'none',
                color: C.purple,
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              {mode === 'login' ? 'Sign Up' : 'Sign In'}
            </button>
          </span>
        </div>

        {/* Info */}
        <div
          style={{
            marginTop: 20,
            padding: '12px',
            background: C.bg,
            borderRadius: 8,
            fontSize: 12,
            color: C.label,
            lineHeight: 1.5,
          }}
        >
          🔒 <strong>Cloud synced</strong> — Your data is encrypted and synced across devices.
        </div>
      </div>
    </div>
  )
}

