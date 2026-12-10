import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Check,
  Clock3,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  RefreshCw,
  UsersRound,
  X,
} from 'lucide-react'
import './EventBookingRequests.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const FILTERS = [
  { value: 'all', label: 'All requests' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
]

const formatDate = (dateValue) => {
  if (!dateValue) return 'Date unavailable'
  const date = new Date(dateValue)
  if (!Number.isFinite(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

const EventBookingRequests = ({ token, onSessionExpired }) => {
  const [requests, setRequests] = useState([])
  const [filter, setFilter] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [workingId, setWorkingId] = useState(null)
  const [workingDecision, setWorkingDecision] = useState(null)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const fetchRequests = useCallback(async () => {
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/event-bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Could not load event booking requests.')
      }
      setRequests(result.data)
    } catch (fetchError) {
      console.error('Failed to load event booking requests:', fetchError)
      setError(fetchError.message || 'Could not load event booking requests.')
    } finally {
      setLoading(false)
    }
  }, [onSessionExpired, token])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const counts = useMemo(() => requests.reduce((totals, request) => {
    const status = FILTERS.some((item) => item.value === request.status) ? request.status : 'other'
    totals.all += 1
    totals[status] = (totals[status] || 0) + 1
    return totals
  }, { all: 0 }), [requests])

  const visibleRequests = filter === 'all'
    ? requests
    : requests.filter((request) => request.status === filter)

  const updateRequest = async (request, decision) => {
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      return
    }

    setWorkingId(request._id)
    setWorkingDecision(decision)
    setError('')
    setFeedback('')
    try {
      const response = await fetch(
        `${API_URL}/event-bookings/${encodeURIComponent(request._id)}/${decision}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || `Could not ${decision} this request.`)
      }

      setRequests((current) => current.map((item) => (
        item._id === request._id
          ? {
            ...item,
            status: result.data.status,
            updatedAt: result.data.updatedAt || item.updatedAt,
          }
          : item
      )))
      setFeedback(result.message || (decision === 'approve' ? 'Booking approved.' : 'Booking rejected.'))
    } catch (actionError) {
      console.error(`Failed to ${decision} event booking:`, actionError)
      setError(actionError.message || `Could not ${decision} this request.`)
    } finally {
      setWorkingId(null)
      setWorkingDecision(null)
    }
  }

  return (
    <section className="booking-requests">
      <header className="booking-requests-heading">
        <div>
          <div className="booking-requests-eyebrow">
            <CalendarDays size={15} aria-hidden="true" />
            <span>EVENT MANAGEMENT</span>
          </div>
          <h1>Event Booking Requests</h1>
          <p>Review customer bookings and approve or reject pending requests.</p>
        </div>
        <button
          className="booking-refresh-button"
          type="button"
          onClick={fetchRequests}
          disabled={loading}
        >
          <RefreshCw size={15} aria-hidden="true" className={loading ? 'is-spinning' : ''} />
          Refresh
        </button>
      </header>

      <div className="booking-summary" aria-label="Booking request totals">
        <div><span>Total requests</span><strong>{loading ? '—' : counts.all}</strong></div>
        <div><span>Pending</span><strong>{loading ? '—' : counts.pending || 0}</strong></div>
        <div><span>Approved</span><strong>{loading ? '—' : counts.approved || 0}</strong></div>
        <div><span>Rejected</span><strong>{loading ? '—' : counts.rejected || 0}</strong></div>
      </div>

      {error && <p className="booking-message is-error" role="alert">{error}</p>}
      {feedback && <p className="booking-message is-success" role="status">{feedback}</p>}

      <section className="booking-list-panel" aria-label="Event booking requests" aria-busy={loading}>
        <div className="booking-filters" aria-label="Filter requests by status">
          {FILTERS.map(({ value, label }) => (
            <button
              type="button"
              key={value}
              className={filter === value ? 'is-active' : ''}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
              {value !== 'all' && <span>{counts[value] || 0}</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="booking-empty-state">Loading booking requests...</p>
        ) : visibleRequests.length > 0 ? (
          <div className="booking-request-list">
            {visibleRequests.map((request) => {
              const isPending = request.status === 'pending'
              const isWorking = workingId === request._id
              const event = request.eventId && typeof request.eventId === 'object' ? request.eventId : null

              return (
                <article className="booking-request-card" key={request._id}>
                  <div className="booking-request-main">
                    <div className="booking-request-title">
                      <div>
                        <p className="booking-request-event-label">Event booking</p>
                        <h2>{event?.title || 'Event unavailable'}</h2>
                      </div>
                      <span className={`booking-status is-${request.status || 'unknown'}`}>
                        {request.status || 'Unknown'}
                      </span>
                    </div>

                    <div className="booking-request-details">
                      <span><CalendarDays size={14} aria-hidden="true" />{formatDate(event?.date)}</span>
                      {event?.location && <span><MapPin size={14} aria-hidden="true" />{event.location}</span>}
                      <span><Clock3 size={14} aria-hidden="true" />Requested {formatDate(request.createdAt)}</span>
                      {request.updatedAt && new Date(request.updatedAt).getTime() > new Date(request.createdAt).getTime() && (
                        <span><RefreshCw size={14} aria-hidden="true" />Updated {formatDate(request.updatedAt)}</span>
                      )}
                    </div>

                    <div className="booking-customer">
                      <div className="booking-customer-heading">
                        <strong>{request.name || 'Customer'}</strong>
                        <span><UsersRound size={14} aria-hidden="true" />{request.guestCount || 1} guest{Number(request.guestCount || 1) === 1 ? '' : 's'}</span>
                      </div>
                      <div className="booking-customer-contact">
                        {request.email && <a href={`mailto:${request.email}`}><Mail size={14} aria-hidden="true" />{request.email}</a>}
                        {request.phone && <a href={`tel:${request.phone}`}><Phone size={14} aria-hidden="true" />{request.phone}</a>}
                      </div>
                      {request.message && (
                        <p className="booking-customer-message">
                          <MessageSquareText size={14} aria-hidden="true" />
                          <span>{request.message}</span>
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <div className="booking-request-actions">
                        <button
                          className="booking-approve-button"
                          type="button"
                          onClick={() => updateRequest(request, 'approve')}
                          disabled={Boolean(workingId)}
                        >
                          <Check size={15} aria-hidden="true" />
                          {isWorking && workingDecision === 'approve' ? 'Approving...' : 'Approve'}
                        </button>
                        <button
                          className="booking-reject-button"
                          type="button"
                          onClick={() => updateRequest(request, 'reject')}
                          disabled={Boolean(workingId)}
                        >
                          <X size={15} aria-hidden="true" />
                          {isWorking && workingDecision === 'reject' ? 'Rejecting...' : 'Reject'}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="booking-empty-state">
            <CalendarDays size={28} aria-hidden="true" />
            <h2>{filter === 'pending' ? 'No pending requests' : 'No booking requests found'}</h2>
            <p>{filter === 'pending' ? 'New customer event bookings will appear here.' : 'Try another status filter to see more requests.'}</p>
          </div>
        )}
      </section>
    </section>
  )
}

export default EventBookingRequests
