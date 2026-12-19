import React, { useCallback, useEffect, useState } from 'react'
import { Bell, ChevronRight, LogOut, Menu, RefreshCw, X } from 'lucide-react'
import './Navbar.css'

const API_URL = process.env.REACT_APP_API_URL || 'https://coffee-shot-production.up.railway.app/api'

const Navbar = ({ user, token, onLogout, onNavigate, onSessionExpired, sidebarOpen, onToggleSidebar }) => {
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [pendingBookings, setPendingBookings] = useState(0)
  const [pendingLaunchRequests, setPendingLaunchRequests] = useState(0)
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [notificationsError, setNotificationsError] = useState('')
  const notificationCount = pendingBookings + pendingLaunchRequests

  const fetchNotifications = useCallback(async () => {
    if (!token) {
      setNotificationsLoading(false)
      return
    }

    setNotificationsLoading(true)
    setNotificationsError('')
    try {
      const responses = await Promise.all([
        fetch(`${API_URL}/event-bookings`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }),
        fetch(`${API_URL}/event-launch-requests`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }),
      ])
      const results = await Promise.all(responses.map(async (response) => ({
        response,
        result: await response.json(),
      })))

      if (responses.some((response) => response.status === 401)) {
        onSessionExpired()
        return
      }

      const invalidResult = results.find(({ response, result }) => (
        !response.ok || !result.success || !Array.isArray(result.data)
      ))
      if (invalidResult) {
        throw new Error(invalidResult.result.message || 'Could not load notifications.')
      }

      setPendingBookings(results[0].result.data.filter((request) => request.status === 'pending').length)
      setPendingLaunchRequests(results[1].result.data.filter((request) => request.status === 'pending').length)
    } catch (error) {
      console.error('Failed to load admin notifications:', error)
      setNotificationsError(error.message || 'Could not load notifications.')
    } finally {
      setNotificationsLoading(false)
    }
  }, [onSessionExpired, token])

  useEffect(() => {
    fetchNotifications()
    const intervalId = window.setInterval(fetchNotifications, 60000)
    return () => window.clearInterval(intervalId)
  }, [fetchNotifications])

  const navigateToRequests = (page) => {
    setNotificationsOpen(false)
    onNavigate(page)
  }

  return (
    <header className="navbar">
      <a className="navbar-brand" href="/" aria-label="CoffeeShot Admin home">
        <span className="navbar-brand-icon" aria-hidden="true">
          <img src="/favicon.png" alt="" />
        </span>
        <span className="navbar-brand-name">CoffeeShot <span>Admin</span></span>
      </a>

      <div className="navbar-actions">
        <button
          className="navbar-menu-toggle"
          type="button"
          aria-label={sidebarOpen ? 'Close admin navigation' : 'Open admin navigation'}
          aria-expanded={sidebarOpen}
          aria-controls="admin-sidebar"
          onClick={onToggleSidebar}
        >
          {sidebarOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <div className="navbar-notification-wrap">
          <button
            className="navbar-notification"
            type="button"
            aria-label={notificationCount ? `Notifications, ${notificationCount} pending` : 'Notifications'}
            aria-expanded={notificationsOpen}
            aria-controls="navbar-notification-panel"
            onClick={() => {
              const nextOpen = !notificationsOpen
              setNotificationsOpen(nextOpen)
              if (nextOpen) fetchNotifications()
            }}
          >
            <Bell size={20} aria-hidden="true" />
            {notificationCount > 0 && (
              <span className="notification-count" aria-hidden="true">
                {notificationCount > 99 ? '99+' : notificationCount}
              </span>
            )}
          </button>
          {notificationsOpen && (
            <section className="navbar-notification-panel" id="navbar-notification-panel" aria-label="Pending notifications">
              <div className="notification-panel-heading">
                <div>
                  <strong>Action required</strong>
                  <span>{notificationCount} pending request{notificationCount === 1 ? '' : 's'}</span>
                </div>
                <button
                  type="button"
                  className="notification-refresh"
                  onClick={fetchNotifications}
                  disabled={notificationsLoading}
                  aria-label="Refresh notifications"
                >
                  <RefreshCw size={15} className={notificationsLoading ? 'is-spinning' : ''} aria-hidden="true" />
                </button>
              </div>
              {notificationsError ? (
                <div className="notification-panel-state is-error" role="alert">
                  <p>{notificationsError}</p>
                  <button type="button" onClick={fetchNotifications}>Try again</button>
                </div>
              ) : notificationsLoading && notificationCount === 0 ? (
                <p className="notification-panel-state" role="status">Loading notifications...</p>
              ) : notificationCount === 0 ? (
                <p className="notification-panel-state" role="status">You’re all caught up.</p>
              ) : (
                <div className="notification-panel-items">
                  {pendingBookings > 0 && (
                    <button type="button" onClick={() => navigateToRequests('Event Requests & Responses')}>
                      <span>
                        <strong>Event booking requests</strong>
                        <small>{pendingBookings} awaiting a decision</small>
                      </span>
                      <ChevronRight size={17} aria-hidden="true" />
                    </button>
                  )}
                  {pendingLaunchRequests > 0 && (
                    <button type="button" onClick={() => navigateToRequests('Event Launch Requests')}>
                      <span>
                        <strong>Event launch requests</strong>
                        <small>{pendingLaunchRequests} awaiting a decision</small>
                      </span>
                      <ChevronRight size={17} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
        <span className="navbar-user">{user?.name || user?.email}</span>
        <button className="navbar-login" type="button" aria-label="Log out" onClick={onLogout}>
          <LogOut size={17} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </header>
  )
}

export default Navbar
