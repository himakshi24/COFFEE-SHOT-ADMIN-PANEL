import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Check,
  Clock3,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  UsersRound,
  X,
} from 'lucide-react'
import './EventLaunchRequests.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const FILTERS = [
  { value: 'all', label: 'All requests' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

const formatDate = (dateValue, time) => {
  if (!dateValue) return 'Date unavailable'
  const parsedDate = new Date(time ? `${dateValue}T${time}` : dateValue)
  if (!Number.isFinite(parsedDate.getTime())) return `${dateValue}${time ? ` · ${time}` : ''}`
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsedDate)
}

const EventLaunchRequests = ({ token, onSessionExpired }) => {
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
      const response = await fetch(`${API_URL}/event-launch-requests`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || 'Could not load event launch requests.')
      }
      setRequests(result.data)
    } catch (fetchError) {
      console.error('Failed to load event launch requests:', fetchError)
      setError(fetchError.message || 'Could not load event launch requests.')
    } finally {
      setLoading(false)
    }
  }, [onSessionExpired, token])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const counts = useMemo(() => requests.reduce((totals, request) => {
    totals.all += 1
    totals[request.status] = (totals[request.status] || 0) + 1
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
        `${API_URL}/event-launch-requests/${encodeURIComponent(request._id)}/${decision}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        }
      )
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Could not ${decision} this request.`)
      }

      const updatedRequest = result.data.request || result.data
      setRequests((current) => current.map((item) => (
        item._id === request._id ? updatedRequest : item
      )))
      setFeedback(result.message || (decision === 'approve' ? 'Request approved.' : 'Request rejected.'))
    } catch (actionError) {
      console.error(`Failed to ${decision} event launch request:`, actionError)
      setError(actionError.message || `Could not ${decision} this request.`)
    } finally {
      setWorkingId(null)
      setWorkingDecision(null)
    }
  }

  return (
    <section className="launch-requests-admin">
      <header className="launch-requests-admin-heading">
        <div>
          <div className="launch-requests-admin-eyebrow">
            <CalendarDays size={15} aria-hidden="true" />
            <span>EVENT MANAGEMENT</span>
          </div>
          <h1>Event Launch Requests</h1>
          <p>Review event proposals from customers and publish approved events.</p>
        </div>
        <button
          className="launch-requests-refresh"
          type="button"
          onClick={fetchRequests}
          disabled={loading}
        >
          <RefreshCw size={15} aria-hidden="true" className={loading ? 'is-spinning' : ''} />
          Refresh
        </button>
      </header>

      <div className="launch-requests-summary" aria-label="Launch request totals">
        <div><span>Total requests</span><strong>{loading ? '—' : counts.all}</strong></div>
        <div><span>Pending</span><strong>{loading ? '—' : counts.pending || 0}</strong></div>
        <div><span>Approved</span><strong>{loading ? '—' : counts.approved || 0}</strong></div>
        <div><span>Rejected</span><strong>{loading ? '—' : counts.rejected || 0}</strong></div>
      </div>

      {error && <p className="launch-requests-message is-error" role="alert">{error}</p>}
      {feedback && <p className="launch-requests-message is-success" role="status">{feedback}</p>}

      <section className="launch-requests-panel" aria-label="Customer event launch requests" aria-busy={loading}>
        <div className="launch-requests-filters" aria-label="Filter launch requests">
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
          <p className="launch-requests-empty">Loading event launch requests...</p>
        ) : visibleRequests.length > 0 ? (
          <div className="launch-requests-list">
            {visibleRequests.map((request) => {
              const isPending = request.status === 'pending'
              const isWorking = workingId === request._id
              return (
                <article className="launch-request-card" key={request._id}>
                  <div className="launch-request-card-heading">
                    <div>
                      <p className="launch-request-card-eyebrow">Customer event proposal</p>
                      <h2>{request.title}</h2>
                    </div>
                    <span className={`launch-request-status is-${request.status || 'unknown'}`}>
                      {request.status || 'Unknown'}
                    </span>
                  </div>
                  <div className="launch-request-meta">
                    <span><CalendarDays size={14} aria-hidden="true" />{formatDate(request.date, request.time)}</span>
                    <span><MapPin size={14} aria-hidden="true" />{request.location}</span>
                    <span><UsersRound size={14} aria-hidden="true" />{request.expectedGuests || 0} expected guests</span>
                    <span><Clock3 size={14} aria-hidden="true" />Submitted {formatDate(request.createdAt)}</span>
                  </div>
                  <p className="launch-request-description">{request.description}</p>
                  <div className="launch-request-contact">
                    <strong>{request.hostName}</strong>
                    {request.email && <a href={`mailto:${request.email}`}><Mail size={14} aria-hidden="true" />{request.email}</a>}
                    {request.phone && <a href={`tel:${request.phone}`}><Phone size={14} aria-hidden="true" />{request.phone}</a>}
                  </div>
                  {request.adminNotes && request.status !== 'pending' && (
                    <p className="launch-request-admin-note">{request.adminNotes}</p>
                  )}
                  {isPending && (
                    <div className="launch-request-actions">
                      <button
                        type="button"
                        className="launch-request-approve"
                        onClick={() => updateRequest(request, 'approve')}
                        disabled={Boolean(workingId)}
                      >
                        <Check size={15} aria-hidden="true" />
                        {isWorking && workingDecision === 'approve' ? 'Approving...' : 'Approve & publish'}
                      </button>
                      <button
                        type="button"
                        className="launch-request-reject"
                        onClick={() => updateRequest(request, 'reject')}
                        disabled={Boolean(workingId)}
                      >
                        <X size={15} aria-hidden="true" />
                        {isWorking && workingDecision === 'reject' ? 'Rejecting...' : 'Reject'}
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        ) : (
          <div className="launch-requests-empty">
            <CalendarDays size={28} aria-hidden="true" />
            <h2>{filter === 'pending' ? 'No pending launch requests' : 'No launch requests found'}</h2>
            <p>{filter === 'pending' ? 'Customer event proposals will appear here.' : 'Try a different status filter.'}</p>
          </div>
        )}
      </section>
    </section>
  )
}

export default EventLaunchRequests
