import React from 'react'
import MenuFood from './MenuFood'
import { cleanup, flushEffects, jsonResponse, render } from '../../testUtils'

describe('MenuFood', () => {
  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
  })

  test('loads and displays menu items from the API', async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({
      success: true,
      data: [{
        _id: 'menu-1',
        name: 'Flat White',
        category: 'Coffee',
        price: 140,
        description: 'Espresso with steamed milk',
        isAvailable: true,
      }],
    }))

    const container = render(
      <MenuFood
        activePage="View Food"
        onNavigate={jest.fn()}
        token="admin-token"
        onSessionExpired={jest.fn()}
      />
    )
    await flushEffects()

    expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/menu$/))
    expect(container.textContent).toContain('Flat White')
    expect(container.textContent).toContain('1 items in your menu')
  })
})
