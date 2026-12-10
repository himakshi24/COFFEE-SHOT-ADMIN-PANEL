import React, { useCallback, useEffect, useState } from 'react'
import { BadgePercent, Pencil, Plus, Tag, Trash2 } from 'lucide-react'
import './Offers.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const EMPTY_FORM = {
  title: '',
  description: '',
  discountPercent: '',
  validUntil: '',
  image: '',
  menuItemId: '',
  isActive: true,
}

const toLocalDateTime = (dateValue) => {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (!Number.isFinite(date.getTime())) return ''
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

const formatDate = (dateValue) => {
  const date = new Date(dateValue)
  if (!Number.isFinite(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const Offers = ({ activePage, onNavigate, token, onSessionExpired }) => {
  const [offers, setOffers] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const isView = activePage === 'View Offers'

  const fetchOffers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/offers`)
      const result = await response.json()
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Could not load offers.')
      }
      setOffers(result.data)
    } catch (fetchError) {
      console.error('Failed to load offers:', fetchError)
      setError(fetchError.message || 'Could not load offers.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOffers()
  }, [fetchOffers])

  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const response = await fetch(`${API_URL}/menu`)
        const result = await response.json()
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || 'Could not load menu items.')
        }
        setMenuItems(result.data)
      } catch (fetchError) {
        console.error('Failed to load menu items for offer linking:', fetchError)
        setError(fetchError.message || 'Could not load menu items.')
      }
    }

    fetchMenuItems()
  }, [])

  const handleTabChange = (page) => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setError('')
    setFeedback('')
    onNavigate(page)
  }

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setError('')
    setFeedback('')
  }

  const handleEdit = (offer) => {
    setEditingId(offer._id)
    setFormData({
      title: offer.title || offer.name || '',
      description: offer.description || '',
      discountPercent: offer.discountPercent ?? '',
      validUntil: toLocalDateTime(offer.validUntil),
      image: offer.image || '',
      menuItemId: offer.menuItemId?._id || offer.menuItemId || '',
      isActive: offer.isActive !== false,
    })
    setError('')
    setFeedback('')
    onNavigate('Add Offer')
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
      const response = await fetch(
        `${API_URL}/offers${editingId ? `/${encodeURIComponent(editingId)}` : ''}`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...formData,
            discountPercent: Number(formData.discountPercent),
            validUntil: new Date(formData.validUntil).toISOString(),
            menuItemId: formData.menuItemId || null,
          }),
        }
      )
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not save this offer.')
      }

      const wasEditing = Boolean(editingId)
      setEditingId(null)
      setFormData(EMPTY_FORM)
      await fetchOffers()
      setFeedback(wasEditing ? 'Offer updated.' : 'Offer created.')
      onNavigate('View Offers')
    } catch (saveError) {
      console.error('Failed to save offer:', saveError)
      setError(saveError.message || 'Could not save this offer.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (offer) => {
    if (!window.confirm(`Delete "${offer.title}"?`)) return
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      return
    }

    setDeletingId(offer._id)
    setError('')
    setFeedback('')
    try {
      const response = await fetch(`${API_URL}/offers/${encodeURIComponent(offer._id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not delete this offer.')
      }
      setFeedback('Offer deleted.')
      await fetchOffers()
    } catch (deleteError) {
      console.error('Failed to delete offer:', deleteError)
      setError(deleteError.message || 'Could not delete this offer.')
    } finally {
      setDeletingId(null)
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setError('')
    setFeedback('')
    onNavigate('View Offers')
  }

  return (
    <section className="offers-page">
      <header className="offers-heading">
        <div>
          <div className="offers-eyebrow">
            <Tag size={15} aria-hidden="true" />
            <span>MENU MANAGEMENT</span>
          </div>
          <h1>Menu Offers</h1>
          <p>Create promotions and manage the offers shown on the customer website.</p>
        </div>
        {isView && (
          <button className="offers-primary-button" type="button" onClick={() => handleTabChange('Add Offer')}>
            <Plus size={16} aria-hidden="true" />
            Add offer
          </button>
        )}
      </header>

      <div className="offers-tabs" role="tablist" aria-label="Offer management">
        <button
          className={`offers-tab${!isView ? ' is-active' : ''}`}
          id="add-offer-tab"
          type="button"
          role="tab"
          aria-selected={!isView}
          aria-controls="offers-panel"
          onClick={() => handleTabChange('Add Offer')}
        >
          <Plus size={15} aria-hidden="true" />
          Add Offer
        </button>
        <button
          className={`offers-tab${isView ? ' is-active' : ''}`}
          id="view-offers-tab"
          type="button"
          role="tab"
          aria-selected={isView}
          aria-controls="offers-panel"
          onClick={() => handleTabChange('View Offers')}
        >
          <Tag size={15} aria-hidden="true" />
          View Offers
          <span>{offers.length}</span>
        </button>
      </div>

      <div className="offers-panel" id="offers-panel" role="tabpanel" aria-labelledby={isView ? 'view-offers-tab' : 'add-offer-tab'}>
        {error && <p className="offers-message is-error" role="alert">{error}</p>}
        {feedback && <p className="offers-message is-success" role="status">{feedback}</p>}

        {isView ? (
          <section aria-labelledby="offers-list-title">
            <div className="offers-list-heading">
              <div>
                <h2 id="offers-list-title">Current offers</h2>
                <p>{offers.length} offer{offers.length === 1 ? '' : 's'} in your promotion list</p>
              </div>
            </div>
            {loading ? (
              <p className="offers-empty-state">Loading offers...</p>
            ) : offers.length === 0 ? (
              <div className="offers-empty-state">
                <BadgePercent size={28} aria-hidden="true" />
                <h3>No offers yet</h3>
                <p>Create an offer to feature a promotion on the customer website.</p>
                <button className="offers-primary-button" type="button" onClick={() => handleTabChange('Add Offer')}>
                  <Plus size={15} aria-hidden="true" />
                  Create offer
                </button>
              </div>
            ) : (
              <div className="offers-table-wrap">
                <table className="offers-table">
                  <thead>
                    <tr>
                      <th scope="col">Offer</th>
                      <th scope="col">Discount</th>
                      <th scope="col">Menu item</th>
                      <th scope="col">Valid until</th>
                      <th scope="col">Status</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {offers.map((offer) => {
                      const title = offer.title || offer.name || 'Incomplete offer'
                      const validUntil = new Date(offer.validUntil).getTime()
                      const isExpired = Number.isFinite(validUntil) && validUntil < Date.now()
                      const isComplete = Boolean(offer.title)
                        && Number.isFinite(Number(offer.discountPercent))
                        && Number.isFinite(validUntil)
                      const isActive = isComplete && offer.isActive !== false && !isExpired
                      return (
                        <tr key={offer._id}>
                          <td>
                            <div className="offers-item-cell">
                              {offer.image ? <img src={offer.image} alt="" /> : (
                                <span className="offers-image-placeholder"><BadgePercent size={17} aria-hidden="true" /></span>
                              )}
                              <span>
                                <strong>{title}</strong>
                                <small>{offer.description}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            <strong className="offers-discount">
                              {Number.isFinite(Number(offer.discountPercent)) ? `${offer.discountPercent}% off` : '—'}
                            </strong>
                          </td>
                          <td>{offer.menuItemId?.name || '—'}</td>
                          <td>{formatDate(offer.validUntil)}</td>
                          <td>
                            <span className={`offers-status${isActive ? ' is-active' : ' is-inactive'}`}>
                              {isActive ? 'Active' : !isComplete ? 'Incomplete' : isExpired ? 'Expired' : 'Paused'}
                            </span>
                          </td>
                          <td>
                            <div className="offers-row-actions">
                              <button type="button" onClick={() => handleEdit(offer)} aria-label={`Edit ${title}`}>
                                <Pencil size={14} aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                className="is-delete"
                                type="button"
                                onClick={() => handleDelete(offer)}
                                disabled={deletingId === offer._id}
                                aria-label={`Delete ${title}`}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                                {deletingId === offer._id ? 'Deleting...' : 'Delete'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <form className="offers-form" onSubmit={handleSubmit}>
            <div className="offers-form-heading">
              <div>
                <h2>{editingId ? 'Edit offer' : 'Create an offer'}</h2>
                <p>Offer details are displayed to customers on the menu page.</p>
              </div>
              <span>* Required fields</span>
            </div>

            <div className="offers-form-grid">
              <label>
                Offer title <b>*</b>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  maxLength="100"
                  placeholder="e.g. Weekend Brunch"
                  required
                />
              </label>
              <label>
                Discount (%) <b>*</b>
                <input
                  type="number"
                  name="discountPercent"
                  value={formData.discountPercent}
                  onChange={handleChange}
                  min="1"
                  max="100"
                  step="1"
                  placeholder="20"
                  required
                />
              </label>
              <label>
                Valid until <b>*</b>
                <input
                  type="datetime-local"
                  name="validUntil"
                  value={formData.validUntil}
                  onChange={handleChange}
                  min={toLocalDateTime(new Date())}
                  required
                />
              </label>
              <label>
                Image URL
                <input
                  type="url"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="https://example.com/offer.jpg"
                />
              </label>
              <label>
                Apply to menu item
                <select
                  name="menuItemId"
                  value={formData.menuItemId}
                  onChange={handleChange}
                >
                  <option value="">No specific menu item</option>
                  {menuItems.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name} · {item.category}
                    </option>
                  ))}
                </select>
                <small className="offers-field-hint">Selecting an item displays this offer on its customer menu card.</small>
              </label>
              <label className="offers-description-field">
                Description <b>*</b>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="4"
                  maxLength="500"
                  placeholder="Describe the offer and any important details"
                  required
                />
              </label>
            </div>

            <label className="offers-active-toggle">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
              />
              <span>
                <strong>Publish this offer</strong>
                <small>Active offers appear to customers until their expiry date.</small>
              </span>
            </label>

            <div className="offers-form-footer">
              <p>Offers with a past expiry date are considered inactive.</p>
              <div>
                {editingId && <button className="offers-secondary-button" type="button" onClick={cancelEdit}>Cancel</button>}
                <button className="offers-primary-button" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create offer'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

export default Offers
