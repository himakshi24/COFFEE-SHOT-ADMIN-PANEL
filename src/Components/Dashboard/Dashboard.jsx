import React, { useCallback, useEffect, useState } from 'react'
import {
  ArrowUpRight,
  BadgePercent,
  CalendarDays,
  CalendarPlus,
  Clock3,
  Coffee,
  ClipboardList,
  Plus,
  Star,
  UtensilsCrossed,
} from 'lucide-react'
import './Dashboard.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'
const EMPTY_DATA = {
  menu: [],
  offers: [],
  events: [],
  bookings: [],
  launchRequests: [],
  menuReviews: [],
  eventReviews: [],
}

const quickActions = [
  { label: 'Add food item', icon: Plus, page: 'Add Food' },
  { label: 'Create an offer', icon: BadgePercent, page: 'Add Offer' },
  { label: 'View events', icon: CalendarPlus, page: 'View Events' },
  { label: 'Review requests', icon: ClipboardList, page: 'Event Requests & Responses' },
]

const statDefinitions = [
  {
    label: 'Menu items',
    detail: 'Across all categories',
    dataKeys: ['menu'],
    icon: UtensilsCrossed,
    tone: 'coffee',
  },
  {
    label: 'Active offers',
    detail: 'Currently published',
    dataKeys: ['offers'],
    icon: BadgePercent,
    tone: 'peach',
  },
  {
    label: 'Upcoming events',
    detail: 'Next 30 days',
    dataKeys: ['events'],
    icon: CalendarDays,
    tone: 'sage',
  },
  {
    label: 'Pending requests',
    detail: 'Need your attention',
    dataKeys: ['bookings', 'launchRequests'],
    icon: ClipboardList,
    tone: 'gold',
  },
]

const getRelativeTime = (dateValue) => {
  const timestamp = new Date(dateValue).getTime()
  if (!Number.isFinite(timestamp)) return ''

  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(timestamp))
}

const Dashboard = ({ onNavigate, token, onSessionExpired }) => {
  const [data, setData] = useState(EMPTY_DATA)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [failedKeys, setFailedKeys] = useState([])

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    setError('')
    const endpoints = [
      { key: 'menu', path: '/menu' },
      { key: 'offers', path: '/offers' },
      { key: 'events', path: '/events' },
      { key: 'bookings', path: '/event-bookings', admin: true },
      { key: 'launchRequests', path: '/event-launch-requests', admin: true },
      { key: 'menuReviews', path: '/menu-reviews' },
      { key: 'eventReviews', path: '/event-reviews' },
    ]

    try {
      const results = await Promise.allSettled(endpoints.map(async ({ path, admin }) => {
        const response = await fetch(`${API_URL}${path}`, {
          headers: admin ? { Authorization: `Bearer ${token}` } : {},
        })
        const result = await response.json()

        if (response.status === 401) {
          onSessionExpired()
          throw new Error('Your admin session has expired. Please sign in again.')
        }
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || `Could not load ${path.slice(1)}.`)
        }
        return result.data
      }))

      const nextData = { ...EMPTY_DATA }
      const failedRequests = []
      const failedDataKeys = []
      results.forEach((result, index) => {
        const { key, path } = endpoints[index]
        if (result.status === 'fulfilled') {
          nextData[key] = result.value
        } else {
          failedDataKeys.push(key)
          failedRequests.push(`${path.slice(1)}: ${result.reason.message}`)
          console.error(`Failed to load dashboard data from ${path}:`, result.reason)
        }
      })

      setData(nextData)
      setFailedKeys(failedDataKeys)
      setError(failedRequests.join(' '))
    } finally {
      setLoading(false)
    }
  }, [onSessionExpired, token])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const now = new Date()
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  const upcomingEvents = data.events
    .filter((event) => {
      const eventDate = new Date(event.date)
      return Number.isFinite(eventDate.getTime()) && eventDate >= now
    })
    .sort((first, second) => new Date(first.date) - new Date(second.date))
  const upcomingInThirtyDays = upcomingEvents.filter((event) => new Date(event.date) <= thirtyDaysFromNow)
  const activeOffers = data.offers.filter((offer) => (
    offer.isActive !== false && new Date(offer.validUntil).getTime() >= now.getTime()
  ))
  const pendingRequestCount = data.bookings.filter((booking) => booking.status === 'pending').length
    + data.launchRequests.filter((request) => request.status === 'pending').length

  const activities = [
    ...data.bookings.map((booking) => ({
      id: `booking-${booking._id}`,
      date: booking.createdAt,
      icon: CalendarDays,
      title: booking.status === 'pending' ? 'New event booking request' : `Event booking ${booking.status}`,
      detail: `${booking.name || 'Customer'} · ${booking.eventId?.title || 'Event booking'}`,
      tone: 'peach',
    })),
    ...data.launchRequests.map((request) => ({
      id: `launch-${request._id}`,
      date: request.createdAt,
      icon: CalendarDays,
      title: request.status === 'pending' ? 'New event proposal received' : `Event proposal ${request.status}`,
      detail: `${request.title} · ${request.hostName}`,
      tone: 'peach',
    })),
    ...data.menuReviews.map((review) => ({
      id: `menu-review-${review._id}`,
      date: review.createdAt,
      icon: Star,
      title: 'A new food review was added',
      detail: `${review.itemId?.name || 'Menu item'} · ${review.rating} star${review.rating === 1 ? '' : 's'}`,
      tone: 'gold',
    })),
    ...data.eventReviews.map((review) => ({
      id: `event-review-${review._id}`,
      date: review.createdAt,
      icon: Star,
      title: 'A new event review was added',
      detail: `${review.eventId?.title || 'Event'} · ${review.rating} star${review.rating === 1 ? '' : 's'}`,
      tone: 'gold',
    })),
    ...data.offers.map((offer) => ({
      id: `offer-${offer._id}`,
      date: offer.createdAt,
      icon: BadgePercent,
      title: 'Offer added',
      detail: offer.title,
      tone: 'sage',
    })),
    ...data.menu.map((item) => ({
      id: `menu-${item._id}`,
      date: item.createdAt,
      icon: UtensilsCrossed,
      title: 'Menu item added',
      detail: item.name,
      tone: 'coffee',
    })),
    ...data.events.map((event) => ({
      id: `event-${event._id}`,
      date: event.createdAt,
      icon: CalendarDays,
      title: 'Event added',
      detail: event.title,
      tone: 'peach',
    })),
  ]
    .filter((activity) => Number.isFinite(new Date(activity.date).getTime()))
    .sort((first, second) => new Date(second.date) - new Date(first.date))
    .slice(0, 4)

  const stats = [
    data.menu.length,
    activeOffers.length,
    upcomingInThirtyDays.length,
    pendingRequestCount,
  ]
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now)

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <div className="dashboard-eyebrow">
            <Coffee size={15} aria-hidden="true" />
            <span>CAFE OVERVIEW</span>
          </div>
          <h1>{greeting}, Admin <span aria-hidden="true">☕</span></h1>
          <p>Here&apos;s what&apos;s happening at your cafe today.</p>
        </div>
        <div className="dashboard-date">
          <CalendarDays size={17} aria-hidden="true" />
          <span>{today}</span>
        </div>
      </div>

      {error && <p className="dashboard-data-error" role="alert">{error}</p>}

      <section className="dashboard-stats" aria-label="Cafe summary" aria-busy={loading}>
        {statDefinitions.map(({ label, detail, dataKeys, icon: Icon, tone }, index) => (
          <article className="dashboard-stat-card" key={label}>
            <div className={`dashboard-stat-icon tone-${tone}`}>
              <Icon size={20} aria-hidden="true" />
            </div>
            <div className="dashboard-stat-copy">
              <p>{label}</p>
              <div className="dashboard-stat-value-row">
                <strong>
                  {loading || dataKeys.some((key) => failedKeys.includes(key))
                    ? '—'
                    : stats[index].toLocaleString('en-IN')}
                </strong>
                <span>{detail}</span>
              </div>
            </div>
            <ArrowUpRight className="dashboard-stat-arrow" size={17} aria-hidden="true" />
          </article>
        ))}
      </section>

      <section className="dashboard-quick-section" aria-labelledby="quick-actions-title">
        <div className="dashboard-section-heading">
          <div>
            <h2 id="quick-actions-title">Quick actions</h2>
            <p>Jump straight into managing your cafe</p>
          </div>
        </div>
        <div className="dashboard-quick-actions">
          {quickActions.map(({ label, icon: Icon, page }) => (
            <button type="button" className="dashboard-quick-action" key={label} onClick={() => onNavigate(page)}>
              <span className="dashboard-quick-icon"><Icon size={18} aria-hidden="true" /></span>
              <span>{label}</span>
              <ArrowUpRight className="dashboard-quick-arrow" size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <div className="dashboard-lower-grid">
        <section className="dashboard-panel" aria-labelledby="activity-title" aria-busy={loading}>
          <div className="dashboard-panel-heading">
            <div>
              <h2 id="activity-title">Recent activity</h2>
              <p>Latest updates from your cafe</p>
            </div>
            <button type="button" className="dashboard-text-button" onClick={() => onNavigate('Event Requests & Responses')}>
              View requests
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="dashboard-activity-list">
            {loading ? (
              <p className="dashboard-empty-state">Loading activity...</p>
            ) : activities.length > 0 ? activities.map(({ id, icon: Icon, title, detail, date, tone }) => (
              <article className="dashboard-activity-item" key={id}>
                <span className={`dashboard-activity-icon tone-${tone}`}>
                  <Icon size={17} aria-hidden="true" />
                </span>
                <div className="dashboard-activity-copy">
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
                <span className="dashboard-activity-time">
                  <Clock3 size={13} aria-hidden="true" />
                  {getRelativeTime(date)}
                </span>
              </article>
            )) : error ? (
              <p className="dashboard-empty-state">Activity is unavailable while one or more sources are unreachable.</p>
            ) : (
              <p className="dashboard-empty-state">No recent activity found.</p>
            )}
          </div>
        </section>

        <section className="dashboard-panel" aria-labelledby="events-title" aria-busy={loading}>
          <div className="dashboard-panel-heading">
            <div>
              <h2 id="events-title">Upcoming events</h2>
              <p>What&apos;s on at CoffeeShot</p>
            </div>
            <button type="button" className="dashboard-icon-button" aria-label="View all events" onClick={() => onNavigate('View Events')}>
              <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="dashboard-event-list">
            {loading ? (
              <p className="dashboard-empty-state">Loading events...</p>
            ) : failedKeys.includes('events') ? (
              <p className="dashboard-empty-state">Upcoming events could not be loaded.</p>
            ) : upcomingEvents.length > 0 ? upcomingEvents.slice(0, 3).map((event) => {
              const eventDate = new Date(event.date)
              const dateParts = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).formatToParts(eventDate)
              const day = dateParts.find((part) => part.type === 'day')?.value
              const month = dateParts.find((part) => part.type === 'month')?.value?.toUpperCase()
              const eventTime = new Intl.DateTimeFormat('en-IN', {
                weekday: 'short',
                hour: 'numeric',
                minute: '2-digit',
              }).format(eventDate)

              return (
                <article className="dashboard-event-item" key={event._id}>
                  <div className="dashboard-event-date">
                    <strong>{day}</strong>
                    <span>{month}</span>
                  </div>
                  <div className="dashboard-event-copy">
                    <h3>{event.title}</h3>
                    <p>{eventTime} · {event.location}</p>
                  </div>
                  <span className="dashboard-event-status">{event.isFeatured ? 'Featured' : 'Upcoming'}</span>
                </article>
              )
            }) : (
              <p className="dashboard-empty-state">No upcoming events found.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

export default Dashboard
