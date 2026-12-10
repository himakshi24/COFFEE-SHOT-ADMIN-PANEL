import React, { useEffect, useState } from 'react'
import { KeyRound, Save, UserRound } from 'lucide-react'
import './SettingsManagement.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const SettingsManagement = ({ user, token, onProfileUpdated, onSessionExpired }) => {
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
  })
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    setProfile({ name: user?.name || '', email: user?.email || '' })
  }, [user])

  const updateProfileField = (event) => {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
    setError('')
    setFeedback('')
  }

  const updatePasswordField = (event) => {
    const { name, value } = event.target
    setPasswords((current) => ({ ...current, [name]: value }))
    setError('')
    setFeedback('')
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    if (!token) {
      onSessionExpired()
      return
    }

    setSavingProfile(true)
    setError('')
    setFeedback('')
    try {
      const response = await fetch(`${API_URL}/users/profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profile),
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Could not update your profile.')
      }

      onProfileUpdated(result.data)
      setProfile({ name: result.data.name, email: result.data.email })
      setFeedback(result.message || 'Profile updated.')
    } catch (saveError) {
      console.error('Failed to update admin profile:', saveError)
      setError(saveError.message || 'Could not update your profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  const changePassword = async (event) => {
    event.preventDefault()
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation do not match.')
      setFeedback('')
      return
    }
    if (!token) {
      onSessionExpired()
      return
    }

    setSavingPassword(true)
    setError('')
    setFeedback('')
    try {
      const response = await fetch(`${API_URL}/users/password`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not change your password.')
      }

      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setFeedback(result.message || 'Password changed.')
    } catch (saveError) {
      console.error('Failed to change admin password:', saveError)
      setError(saveError.message || 'Could not change your password.')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <section className="settings-management">
      <header className="settings-heading">
        <div>
          <p className="settings-eyebrow">ACCOUNT PREFERENCES</p>
          <h1>Settings</h1>
          <p>Update your admin profile and account password.</p>
        </div>
      </header>

      {error && <p className="settings-message is-error" role="alert">{error}</p>}
      {feedback && <p className="settings-message is-success" role="status">{feedback}</p>}

      <div className="settings-sections">
        <form className="settings-card" onSubmit={saveProfile}>
          <div className="settings-card-heading">
            <UserRound size={19} aria-hidden="true" />
            <div>
              <h2>Admin profile</h2>
              <p>These details are shown in the admin panel.</p>
            </div>
          </div>
          <label>
            Name
            <input
              type="text"
              name="name"
              autoComplete="name"
              value={profile.name}
              onChange={updateProfileField}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={profile.email}
              onChange={updateProfileField}
              required
            />
          </label>
          <button className="settings-submit" type="submit" disabled={savingProfile}>
            <Save size={15} aria-hidden="true" />
            {savingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </form>

        <form className="settings-card" onSubmit={changePassword}>
          <div className="settings-card-heading">
            <KeyRound size={19} aria-hidden="true" />
            <div>
              <h2>Change password</h2>
              <p>Confirm your current password before choosing a new one.</p>
            </div>
          </div>
          <label>
            Current password
            <input
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              value={passwords.currentPassword}
              onChange={updatePasswordField}
              required
            />
          </label>
          <label>
            New password
            <input
              type="password"
              name="newPassword"
              autoComplete="new-password"
              minLength="6"
              value={passwords.newPassword}
              onChange={updatePasswordField}
              required
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              minLength="6"
              value={passwords.confirmPassword}
              onChange={updatePasswordField}
              required
            />
          </label>
          <button className="settings-submit" type="submit" disabled={savingPassword}>
            <KeyRound size={15} aria-hidden="true" />
            {savingPassword ? 'Changing...' : 'Change password'}
          </button>
        </form>
      </div>
    </section>
  )
}

export default SettingsManagement
