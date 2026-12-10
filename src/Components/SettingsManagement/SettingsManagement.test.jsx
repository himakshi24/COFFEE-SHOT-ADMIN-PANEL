import React from 'react'
import SettingsManagement from './SettingsManagement'
import { change, cleanup, flushEffects, jsonResponse, render, submit } from '../../testUtils'

describe('SettingsManagement', () => {
  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
  })

  test('updates the profile and notifies the app of the saved admin', async () => {
    const updatedUser = {
      id: 'admin-1',
      name: 'Cafe Manager',
      email: 'manager@example.com',
      role: 'admin',
    }
    const onProfileUpdated = jest.fn()
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({
      success: true,
      message: 'Profile updated successfully.',
      data: updatedUser,
    }))

    const container = render(
      <SettingsManagement
        user={{ name: 'Manager', email: 'old@example.com', role: 'admin' }}
        token="admin-token"
        onProfileUpdated={onProfileUpdated}
        onSessionExpired={jest.fn()}
      />
    )
    change(container.querySelector('[name="name"]'), 'Cafe Manager')
    change(container.querySelector('[name="email"]'), 'manager@example.com')
    submit(container.querySelectorAll('form')[0])
    await flushEffects()

    const [url, options] = global.fetch.mock.calls[0]
    expect(url).toMatch(/\/users\/profile$/)
    expect(options.method).toBe('PATCH')
    expect(options.headers.Authorization).toBe('Bearer admin-token')
    expect(JSON.parse(options.body)).toEqual({
      name: 'Cafe Manager',
      email: 'manager@example.com',
    })
    expect(onProfileUpdated).toHaveBeenCalledWith(updatedUser)
    expect(container.textContent).toContain('Profile updated successfully.')
  })

  test('does not send a password change when confirmation does not match', async () => {
    global.fetch = jest.fn()
    const container = render(
      <SettingsManagement
        user={{ name: 'Manager', email: 'manager@example.com' }}
        token="admin-token"
        onProfileUpdated={jest.fn()}
        onSessionExpired={jest.fn()}
      />
    )

    change(container.querySelector('[name="currentPassword"]'), 'current-password')
    change(container.querySelector('[name="newPassword"]'), 'new-password')
    change(container.querySelector('[name="confirmPassword"]'), 'different-password')
    submit(container.querySelectorAll('form')[1])
    await flushEffects()

    expect(global.fetch).not.toHaveBeenCalled()
    expect(container.textContent).toContain('New password and confirmation do not match.')
  })

  test('changes the password using the current password and clears the form', async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({
      success: true,
      message: 'Password changed successfully.',
    }))
    const container = render(
      <SettingsManagement
        user={{ name: 'Manager', email: 'manager@example.com' }}
        token="admin-token"
        onProfileUpdated={jest.fn()}
        onSessionExpired={jest.fn()}
      />
    )

    change(container.querySelector('[name="currentPassword"]'), 'current-password')
    change(container.querySelector('[name="newPassword"]'), 'new-password')
    change(container.querySelector('[name="confirmPassword"]'), 'new-password')
    submit(container.querySelectorAll('form')[1])
    await flushEffects()

    const [url, options] = global.fetch.mock.calls[0]
    expect(url).toMatch(/\/users\/password$/)
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({
      currentPassword: 'current-password',
      newPassword: 'new-password',
    })
    expect(container.querySelector('[name="currentPassword"]').value).toBe('')
    expect(container.textContent).toContain('Password changed successfully.')
  })

  test('ends the admin session when a protected settings request returns 401', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({
      success: false,
      message: 'Invalid or expired token.',
    }, 401))
    const onSessionExpired = jest.fn()
    const container = render(
      <SettingsManagement
        user={{ name: 'Manager', email: 'manager@example.com' }}
        token="expired-token"
        onProfileUpdated={jest.fn()}
        onSessionExpired={onSessionExpired}
      />
    )

    submit(container.querySelectorAll('form')[0])
    await flushEffects()

    expect(onSessionExpired).toHaveBeenCalledTimes(1)
  })
})
