import { describe, expect, test } from 'vitest'
import { formatDuration } from './format-duration'

describe('formatDuration', () => {
  test('writes a short run in milliseconds', () => {
    expect(formatDuration(80, 'en')).toBe('80 ms')
  })

  test('writes a run of a second or more in seconds with one decimal', () => {
    expect(formatDuration(1250, 'en')).toBe('1.3 sec')
    expect(formatDuration(12_000, 'en')).toBe('12 sec')
  })

  test('follows the language', () => {
    expect(formatDuration(1250, 'uk')).toBe('1,3 с')
  })
})
