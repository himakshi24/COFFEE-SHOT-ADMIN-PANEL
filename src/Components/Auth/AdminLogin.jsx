import React, { useState } from 'react'
import { Coffee, LogIn } from 'lucide-react'
import './AdminLogin.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const AdminLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to sign in.')
      }
      if (!data.token || data.user?.role !== 'admin') {
        throw new Error('This account does not have administrator access.')
      }

      onLogin({ token: data.token, user: data.user })
    } catch (loginError) {
      console.error('Admin sign-in failed:', loginError)
      setError(loginError.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <div className="admin-login-brand-icon" aria-hidden="true">
          <Coffee size={24} />
        </div>
        <p className="admin-login-eyebrow">CoffeeShot Admin</p>
        <h1 id="admin-login-title">Welcome back</h1>
        <p className="admin-login-description">Sign in with an administrator account to continue.</p>

        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading}>
            <LogIn size={17} aria-hidden="true" />
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default AdminLogin
