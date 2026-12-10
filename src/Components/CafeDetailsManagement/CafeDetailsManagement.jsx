import React, { useCallback, useEffect, useState } from 'react'
import { Clock3, Mail, MapPin, Phone, Save, Store } from 'lucide-react'
import './CafeDetailsManagement.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const EMPTY_DETAILS = {
  cafeName: '',
  address: '',
  mapUrl: '',
  phone: '',
  email: '',
  openingHours: '',
  franchiseMessage: '',
}

const CafeDetailsManagement = ({ token, onSessionExpired }) => {
  const [details, setDetails] = useState(EMPTY_DETAILS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const fetchDetails = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/cafe-details`)
      const result = await response.json()
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Could not load cafe details.')
      }
      setDetails({
        ...EMPTY_DETAILS,
        ...Object.fromEntries(Object.keys(EMPTY_DETAILS).map((field) => [field, result.data[field] || ''])),
      })
    } catch (fetchError) {
      console.error('Failed to load cafe details:', fetchError)
      setError(fetchError.message || 'Could not load cafe details.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  const handleChange = (event) => {
    const { name, value } = event.target
    setDetails((current) => ({ ...current, [name]: value }))
    setError('')
    setFeedback('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      return
    }

    setSaving(true)
    setError('')
    setFeedback('')
    try {
      const response = await fetch(`${API_URL}/cafe-details`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(details),
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Could not save cafe details.')
      }
      setDetails({
        ...EMPTY_DETAILS,
        ...Object.fromEntries(Object.keys(EMPTY_DETAILS).map((field) => [field, result.data[field] || ''])),
      })
      setFeedback(result.message || 'Cafe details saved.')
    } catch (saveError) {
      console.error('Failed to save cafe details:', saveError)
      setError(saveError.message || 'Could not save cafe details.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="cafe-details-management">
      <header className="cafe-details-heading">
        <div>
          <div className="cafe-details-eyebrow">
            <Store size={15} aria-hidden="true" />
            <span>FRANCHISE MANAGEMENT</span>
          </div>
          <h1>Cafe Details</h1>
          <p>Update the public location, contact, opening hours, and franchise information.</p>
        </div>
        <button className="cafe-details-refresh" type="button" onClick={fetchDetails} disabled={loading || saving}>
          Refresh
        </button>
      </header>

      {error && <p className="cafe-details-message is-error" role="alert">{error}</p>}
      {feedback && <p className="cafe-details-message is-success" role="status">{feedback}</p>}
      {loading ? (
        <p className="cafe-details-loading" role="status">Loading cafe details...</p>
      ) : (
        <form className="cafe-details-form" onSubmit={handleSubmit}>
          <section className="cafe-details-section" aria-labelledby="cafe-location-title">
            <div className="cafe-details-section-heading">
              <MapPin size={17} aria-hidden="true" />
              <div>
                <h2 id="cafe-location-title">Cafe location</h2>
                <p>This address and map link are displayed on the customer Contact page.</p>
              </div>
            </div>
            <div className="cafe-details-grid">
              <label>
                Cafe name <b>*</b>
                <input name="cafeName" value={details.cafeName} onChange={handleChange} maxLength="100" required />
              </label>
              <label>
                Map URL
                <input
                  type="url"
                  name="mapUrl"
                  value={details.mapUrl}
                  onChange={handleChange}
                  maxLength="1000"
                  placeholder="https://maps.google.com/..."
                />
              </label>
              <label className="cafe-details-wide">
                Address <b>*</b>
                <textarea name="address" value={details.address} onChange={handleChange} rows="3" maxLength="500" required />
              </label>
            </div>
          </section>

          <section className="cafe-details-section" aria-labelledby="cafe-contact-title">
            <div className="cafe-details-section-heading">
              <Phone size={17} aria-hidden="true" />
              <div>
                <h2 id="cafe-contact-title">Public contact</h2>
                <p>Customers use these details for cafe and franchise enquiries.</p>
              </div>
            </div>
            <div className="cafe-details-grid">
              <label>
                Phone <b>*</b>
                <span className="cafe-details-input-with-icon">
                  <Phone size={15} aria-hidden="true" />
                  <input type="tel" name="phone" value={details.phone} onChange={handleChange} maxLength="40" required />
                </span>
              </label>
              <label>
                Contact email <b>*</b>
                <span className="cafe-details-input-with-icon">
                  <Mail size={15} aria-hidden="true" />
                  <input type="email" name="email" value={details.email} onChange={handleChange} maxLength="254" required />
                </span>
              </label>
              <label className="cafe-details-wide">
                <span className="cafe-details-label-icon"><Clock3 size={14} aria-hidden="true" />Opening hours <b>*</b></span>
                <textarea name="openingHours" value={details.openingHours} onChange={handleChange} rows="3" maxLength="1000" required />
              </label>
            </div>
          </section>

          <section className="cafe-details-section" aria-labelledby="franchise-info-title">
            <div className="cafe-details-section-heading">
              <Store size={17} aria-hidden="true" />
              <div>
                <h2 id="franchise-info-title">Franchise information</h2>
                <p>This message appears in the franchise banner on the customer Contact page.</p>
              </div>
            </div>
            <label className="cafe-details-franchise-field">
              Franchise message <b>*</b>
              <textarea name="franchiseMessage" value={details.franchiseMessage} onChange={handleChange} rows="4" maxLength="1000" required />
            </label>
          </section>

          <footer className="cafe-details-footer">
            <p>Changes are published to the customer website when saved.</p>
            <button className="cafe-details-save" type="submit" disabled={saving}>
              <Save size={15} aria-hidden="true" />
              {saving ? 'Saving...' : 'Save cafe details'}
            </button>
          </footer>
        </form>
      )}
    </section>
  )
}

export default CafeDetailsManagement
