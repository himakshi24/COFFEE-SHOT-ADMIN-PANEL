import React from 'react'
import ReviewsManagement from './ReviewsManagement'
import { change, cleanup, flushEffects, jsonResponse, render, submit } from '../../testUtils'

describe('ReviewsManagement', () => {
  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
  })

  test('saves an admin reply without offering review deletion', async () => {
    const review = {
      _id: 'review-1',
      customer: 'Sam',
      rating: 5,
      message: 'Great coffee.',
      createdAt: '2026-12-01T10:00:00.000Z',
      itemId: { name: 'Flat White', category: 'Coffee' },
      adminReply: '',
    }
    global.fetch = jest.fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: [review] }))
      .mockResolvedValueOnce(jsonResponse({
        success: true,
        message: 'Reply saved successfully.',
        data: { ...review, adminReply: 'Thank you for visiting!' },
      }))

    const container = render(
      <ReviewsManagement
        reviewType="food"
        token="admin-token"
        onSessionExpired={jest.fn()}
      />
    )
    await flushEffects()

    const replyInput = container.querySelector('textarea')
    change(replyInput, 'Thank you for visiting!')
    submit(container.querySelector('.review-reply-form'))
    await flushEffects()

    const [url, options] = global.fetch.mock.calls[1]
    expect(url).toMatch(/\/menu-reviews\/review-1\/reply$/)
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({ reply: 'Thank you for visiting!' })
    expect(container.textContent).toContain('Reply saved successfully.')
    expect(container.textContent.toLowerCase()).not.toContain('delete')
    expect(container.textContent.toLowerCase()).not.toContain('remove')
  })
})
