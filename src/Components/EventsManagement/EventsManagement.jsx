import React, { useCallback, useEffect, useState } from 'react'
import { CalendarDays, Clock3, ImagePlus, MapPin, Pencil, Plus, Star, Trash2, X } from 'lucide-react'
import './EventsManagement.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const EMPTY_FORM = {
  title: '',
  description: '',
  date: '',
  location: '',
  image: '',
  isFeatured: false,
}

const toLocalDateTime = (dateValue) => {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (!Number.isFinite(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

const formatDate = (dateValue) => {
  const date = new Date(dateValue)
  if (!Number.isFinite(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const EventsManagement = ({ token, onSessionExpired }) => {
  const [events, setEvents] = useState([])
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/events`)
      const result = await response.json()
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Could not load events.')
      }
      setEvents(result.data)
    } catch (fetchError) {
      console.error('Failed to load events:', fetchError)
      setError(fetchError.message || 'Could not load events.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const resetForm = () => {
    setFormData(EMPTY_FORM)
    setEditingId(null)
    setFormOpen(false)
  }

  const startCreate = () => {
    setFormData(EMPTY_FORM)
    setEditingId(null)
    setError('')
    setFeedback('')
    setFormOpen(true)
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

  const handleEdit = (eventItem) => {
    setFormData({
      title: eventItem.title || '',
      description: eventItem.description || '',
      date: toLocalDateTime(eventItem.date),
      location: eventItem.location || '',
      image: eventItem.image || '',
      isFeatured: Boolean(eventItem.isFeatured),
    })
    setEditingId(eventItem._id)
    setError('')
    setFeedback('')
    setFormOpen(true)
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
        `${API_URL}/events${editingId ? `/${encodeURIComponent(editingId)}` : ''}`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...formData,
            date: new Date(formData.date).toISOString(),
          }),
        }
      )
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not save this event.')
      }

      const wasEditing = Boolean(editingId)
      resetForm()
      await fetchEvents()
      setFeedback(wasEditing ? 'Event updated.' : 'Event created.')
    } catch (saveError) {
      console.error('Failed to save event:', saveError)
      setError(saveError.message || 'Could not save this event.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (eventItem) => {
    if (!window.confirm(`Delete "${eventItem.title}"?`)) return
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      return
    }

    setDeletingId(eventItem._id)
    setError('')
    setFeedback('')
    try {
      const response = await fetch(`${API_URL}/events/${encodeURIComponent(eventItem._id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not delete this event.')
      }
      if (editingId === eventItem._id) resetForm()
      await fetchEvents()
      setFeedback('Event deleted.')
    } catch (deleteError) {
      console.error('Failed to delete event:', deleteError)
      setError(deleteError.message || 'Could not delete this event.')
    } finally {
      setDeletingId(null)
    }
  }

  const now = Date.now()
  const upcomingCount = events.filter((eventItem) => new Date(eventItem.date).getTime() >= now).length

  return (
    <section className="events-management">
      <header className="events-management-heading">
        <div>
          <div className="events-management-eyebrow">
            <CalendarDays size={15} aria-hidden="true" />
            <span>EVENT MANAGEMENT</span>
          </div>
          <h1>Events</h1>
          <p>Create and manage events displayed on the customer website.</p>
        </div>
        {!formOpen && (
          <button className="events-primary-button" type="button" onClick={startCreate}>
            <Plus size={16} aria-hidden="true" />
            Create event
          </button>
        )}
      </header>

      <div className="events-summary" aria-label="Event summary">
        <div>
          <span>Total events</span>
          <strong>{loading ? '—' : events.length}</strong>
        </div>
        <div>
          <span>Upcoming</span>
          <strong>{loading ? '—' : upcomingCount}</strong>
        </div>
      </div>

      {error && <p className="events-message is-error" role="alert">{error}</p>}
      {feedback && <p className="events-message is-success" role="status">{feedback}</p>}

      {formOpen && (
        <form className="events-form" onSubmit={handleSubmit}>
          <div className="events-form-heading">
            <div>
              <h2>{editingId ? 'Edit event' : 'Create an event'}</h2>
              <p>Event details are shown to customers in the events section.</p>
            </div>
            <button type="button" className="events-close-button" onClick={resetForm} aria-label="Close event form">
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="events-form-grid">
            <label>
              Event title <b>*</b>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                maxLength="120"
                placeholder="e.g. Latte Art Workshop"
                required
              />
            </label>
            <label>
              Date and time <b>*</b>
              <input
                type="datetime-local"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              Location <b>*</b>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                maxLength="160"
                placeholder="e.g. Coffee Shot, Main Hall"
                required
              />
            </label>
            <label>
              Image URL
              <span className="events-image-input">
                <ImagePlus size={15} aria-hidden="true" />
                <input
                  type="url"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="https://example.com/event.jpg"
                />
              </span>
            </label>
            <label className="events-description-field">
              Description <b>*</b>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                maxLength="1000"
                placeholder="Describe the event for customers"
                required
              />
            </label>
          </div>

          <label className="events-featured-toggle">
            <input
              type="checkbox"
              name="isFeatured"
              checked={formData.isFeatured}
              onChange={handleChange}
            />
            <span>
              <strong>Feature this event</strong>
              <small>Featured events are highlighted on the customer website.</small>
            </span>
          </label>

          <div className="events-form-footer">
            <p>* Required fields</p>
            <div>
              <button className="events-secondary-button" type="button" onClick={resetForm}>Cancel</button>
              <button className="events-primary-button" type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create event'}
              </button>
            </div>
          </div>
        </form>
      )}

      <section className="events-list-section" aria-labelledby="events-list-title" aria-busy={loading}>
        <div className="events-list-heading">
          <div>
            <h2 id="events-list-title">All events</h2>
            <p>{loading ? 'Loading events...' : `${events.length} event${events.length === 1 ? '' : 's'} in your calendar`}</p>
          </div>
        </div>

        {loading ? (
          <p className="events-empty-state">Loading events...</p>
        ) : events.length > 0 ? (
          <div className="events-card-grid">
            {events.map((eventItem) => {
              const isUpcoming = new Date(eventItem.date).getTime() >= now
              return (
                <article className="events-card" key={eventItem._id}>
                  <div className="events-card-image">
                    {eventItem.image ? (
                      <img src={eventItem.image} alt="" />
                    ) : (
                      <span><CalendarDays size={28} aria-hidden="true" /></span>
                    )}
                    <span className={`events-card-status${isUpcoming ? ' is-upcoming' : ' is-past'}`}>
                      {isUpcoming ? 'Upcoming' : 'Past'}
                    </span>
                    {eventItem.isFeatured && (
                      <span className="events-card-featured"><Star size={12} fill="currentColor" aria-hidden="true" /> Featured</span>
                    )}
                  </div>
                  <div className="events-card-content">
                    <h3>{eventItem.title}</h3>
                    <p className="events-card-description">{eventItem.description}</p>
                    <div className="events-card-meta">
                      <span><Clock3 size={14} aria-hidden="true" />{formatDate(eventItem.date)}</span>
                      <span><MapPin size={14} aria-hidden="true" />{eventItem.location}</span>
                    </div>
                    <div className="events-card-footer">
                      <span>{eventItem.reviewCount || 0} review{eventItem.reviewCount === 1 ? '' : 's'}</span>
                      <div>
                        <button type="button" onClick={() => handleEdit(eventItem)} aria-label={`Edit ${eventItem.title}`}>
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          className="is-delete"
                          type="button"
                          onClick={() => handleDelete(eventItem)}
                          disabled={deletingId === eventItem._id}
                          aria-label={`Delete ${eventItem.title}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          {deletingId === eventItem._id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="events-empty-state">
            <CalendarDays size={28} aria-hidden="true" />
            <h3>No events yet</h3>
            <p>Create an event to publish it on the customer website.</p>
            <button className="events-primary-button" type="button" onClick={startCreate}>
              <Plus size={15} aria-hidden="true" />
              Create event
            </button>
          </div>
        )}
      </section>
    </section>
  )
}

export default EventsManagement
