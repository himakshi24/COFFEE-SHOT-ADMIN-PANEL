import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarDays, MessageSquareText, RefreshCw, Search, Send, Star } from 'lucide-react'
import './ReviewsManagement.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const STAR_VALUES = [1, 2, 3, 4, 5]
const REVIEW_CONFIG = {
  food: {
    title: 'Food Reviews',
    endpoint: 'menu-reviews',
    targetLabel: 'Menu item',
    getTarget: (review) => review.itemId?.name || 'Menu item unavailable',
    getContext: (review) => review.itemId?.category || '',
  },
  event: {
    title: 'Event Reviews',
    endpoint: 'event-reviews',
    targetLabel: 'Event',
    getTarget: (review) => review.eventId?.title || 'Event unavailable',
    getContext: (review) => review.eventId?.location || '',
  },
}

const formatDate = (dateValue) => {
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

const ReviewsManagement = ({ reviewType, token, onSessionExpired }) => {
  const config = REVIEW_CONFIG[reviewType]
  const [reviews, setReviews] = useState([])
  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [replyDrafts, setReplyDrafts] = useState({})
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const fetchReviews = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${API_URL}/${config.endpoint}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || `Could not load ${config.title.toLowerCase()}.`)
      }
      setReviews(result.data)
    } catch (fetchError) {
      console.error(`Failed to load ${config.title.toLowerCase()}:`, fetchError)
      setError(fetchError.message || `Could not load ${config.title.toLowerCase()}.`)
    } finally {
      setLoading(false)
    }
  }, [config, onSessionExpired, token])

  useEffect(() => {
    fetchReviews()
  }, [fetchReviews])

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length
    : 0

  const filteredReviews = useMemo(() => {
    const query = search.trim().toLowerCase()
    return reviews.filter((review) => {
      if (ratingFilter !== 'all' && Number(review.rating) !== Number(ratingFilter)) return false
      if (!query) return true
      return [
        review.customer,
        review.message,
        review.adminReply,
        config.getTarget(review),
        config.getContext(review),
      ].some((value) => String(value || '').toLowerCase().includes(query))
    })
  }, [config, ratingFilter, reviews, search])

  const saveReply = async (review) => {
    const reply = (replyDrafts[review._id] ?? review.adminReply ?? '').trim()
    if (!reply || reply === (review.adminReply || '')) return
    if (!token) {
      setError('Your admin session is missing. Please sign in again.')
      onSessionExpired()
      return
    }

    setSavingId(review._id)
    setError('')
    setFeedback('')
    try {
      const response = await fetch(`${API_URL}/${config.endpoint}/${encodeURIComponent(review._id)}/reply`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reply }),
      })
      const result = await response.json()
      if (response.status === 401) onSessionExpired()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not save your reply.')
      }

      setReviews((current) => current.map((item) => (
        item._id === review._id ? { ...item, ...result.data } : item
      )))
      setReplyDrafts((current) => ({ ...current, [review._id]: result.data.adminReply }))
      setFeedback(result.message || 'Reply saved.')
    } catch (replyError) {
      console.error('Failed to save review reply:', replyError)
      setError(replyError.message || 'Could not save your reply.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <section className="reviews-management">
      <header className="reviews-management-heading">
        <div>
          <div className="reviews-management-eyebrow">
            <MessageSquareText size={15} aria-hidden="true" />
            <span>REVIEWS &amp; RATINGS</span>
          </div>
          <h1>{config.title}</h1>
          <p>Read customer feedback and respond on behalf of CoffeeShot.</p>
        </div>
        <button className="reviews-refresh-button" type="button" onClick={fetchReviews} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" className={loading ? 'is-spinning' : ''} />
          Refresh
        </button>
      </header>

      <div className="reviews-summary" aria-label="Review summary">
        <div><span>Total reviews</span><strong>{loading ? '—' : reviews.length}</strong></div>
        <div>
          <span>Average rating</span>
          <strong>{loading ? '—' : reviews.length ? `${averageRating.toFixed(1)} / 5` : '—'}</strong>
        </div>
      </div>

      {error && <p className="reviews-message is-error" role="alert">{error}</p>}
      {feedback && <p className="reviews-message is-success" role="status">{feedback}</p>}

      <section className="reviews-list-panel" aria-label={`${config.title} list`} aria-busy={loading}>
        <div className="reviews-toolbar">
          <label className="reviews-search">
            <Search size={16} aria-hidden="true" />
            <span className="visually-hidden">Search reviews</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}...`}
            />
          </label>
          <label className="reviews-rating-filter">
            <span>Rating</span>
            <select value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}>
              <option value="all">All ratings</option>
              {STAR_VALUES.map((rating) => <option key={rating} value={rating}>{rating} star{rating === 1 ? '' : 's'}</option>)}
            </select>
          </label>
        </div>

        {loading ? (
          <p className="reviews-empty-state">Loading reviews...</p>
        ) : filteredReviews.length > 0 ? (
          <div className="reviews-card-list">
            {filteredReviews.map((review) => (
              <article className="review-moderation-card" key={review._id}>
                <div className="review-moderation-topline">
                  <div>
                    <p className="review-moderation-target-label">{config.targetLabel}</p>
                    <h2>{config.getTarget(review)}</h2>
                    {config.getContext(review) && <p className="review-moderation-context">{config.getContext(review)}</p>}
                  </div>
                </div>

                <div className="review-moderation-meta">
                  <strong>{review.customer || review.userId?.name || 'Customer'}</strong>
                  <span className="review-rating" aria-label={`${review.rating} out of 5 stars`}>
                    {STAR_VALUES.map((star) => (
                      <Star
                        key={star}
                        size={14}
                        aria-hidden="true"
                        fill={star <= Number(review.rating) ? 'currentColor' : 'none'}
                      />
                    ))}
                    <span>{Number(review.rating).toFixed(1)}</span>
                  </span>
                  <span className="review-created-at">
                    <CalendarDays size={13} aria-hidden="true" />
                    {formatDate(review.createdAt)}
                  </span>
                </div>
                <p className="review-moderation-message">{review.message}</p>
                <form
                  className="review-reply-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    saveReply(review)
                  }}
                >
                  <label htmlFor={`reply-${review._id}`}>Reply as CoffeeShot</label>
                  <textarea
                    id={`reply-${review._id}`}
                    value={replyDrafts[review._id] ?? review.adminReply ?? ''}
                    onChange={(event) => setReplyDrafts((current) => ({
                      ...current,
                      [review._id]: event.target.value,
                    }))}
                    placeholder="Write a thoughtful response..."
                    rows="3"
                    required
                  />
                  <button
                    className="review-reply-button"
                    type="submit"
                    disabled={Boolean(savingId) || !(replyDrafts[review._id] ?? review.adminReply ?? '').trim() || (replyDrafts[review._id] ?? review.adminReply ?? '').trim() === (review.adminReply || '')}
                  >
                    <Send size={14} aria-hidden="true" />
                    {savingId === review._id ? 'Saving...' : review.adminReply ? 'Update reply' : 'Reply'}
                  </button>
                </form>
              </article>
            ))}
          </div>
        ) : (
          <div className="reviews-empty-state">
            <MessageSquareText size={27} aria-hidden="true" />
            <h2>{reviews.length ? 'No matching reviews' : 'No reviews yet'}</h2>
            <p>{reviews.length ? 'Adjust the search or rating filter.' : 'Customer reviews will appear here when submitted.'}</p>
          </div>
        )}
      </section>
    </section>
  )
}

export default ReviewsManagement
