import { describe, expect, test } from 'vitest'
import { formatUnreadCount } from './format-unread-count'

describe('formatUnreadCount', () => {
  test.each([
    [1, '1'],
    [99, '99'],
    [100, '99+'],
    [250, '99+'],
  ])('shows %i as %s', (count, text) => {
    expect(formatUnreadCount(count)).toBe(text)
  })
})
