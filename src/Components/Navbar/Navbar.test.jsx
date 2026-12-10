import React from 'react'
import Navbar from './Navbar'
import { cleanup, click, flushEffects, jsonResponse, render } from '../../testUtils'

describe('Navbar notifications', () => {
  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
  })

  test('shows the supplied logo in the navbar brand', () => {
    const container = render(
      <Navbar
        user={{ name: 'Manager' }}
        token=""
        onLogout={jest.fn()}
        onNavigate={jest.fn()}
        onSessionExpired={jest.fn()}
      />
    )
    const logo = container.querySelector('.navbar-brand-icon img')

    expect(logo.getAttribute('src')).toBe('/favicon.png')
    expect(logo.getAttribute('alt')).toBe('')
  })

  test('shows pending request counts and navigates to the matching queue', async () => {
    global.fetch = jest.fn((url) => Promise.resolve(jsonResponse({
      success: true,
      data: url.includes('event-bookings')
        ? [{ status: 'pending' }, { status: 'approved' }, { status: 'pending' }]
        : [{ status: 'pending' }],
    })))
    const onNavigate = jest.fn()
    const container = render(
      <Navbar
        user={{ name: 'Manager' }}
        token="admin-token"
        onLogout={jest.fn()}
        onNavigate={onNavigate}
        onSessionExpired={jest.fn()}
      />
    )
    await flushEffects()

    const notificationButton = container.querySelector('.navbar-notification')
    expect(notificationButton.getAttribute('aria-label')).toBe('Notifications, 3 pending')

    click(notificationButton)
    await flushEffects()
    expect(container.textContent).toContain('2 awaiting a decision')
    expect(container.textContent).toContain('1 awaiting a decision')

    const launchRequestButton = Array.from(container.querySelectorAll('.notification-panel-items button'))
      .find((button) => button.textContent.includes('Event launch requests'))
    click(launchRequestButton)
    expect(onNavigate).toHaveBeenCalledWith('Event Launch Requests')
  })

  test('ends the admin session when the protected notification APIs return 401', async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({
      success: false,
      message: 'Invalid or expired token.',
    }, 401))
    const onSessionExpired = jest.fn()

    render(
      <Navbar
        user={{ name: 'Manager' }}
        token="expired-token"
        onLogout={jest.fn()}
        onNavigate={jest.fn()}
        onSessionExpired={onSessionExpired}
      />
    )
    await flushEffects()

    expect(onSessionExpired).toHaveBeenCalledTimes(1)
  })
})
