import { describe, expect, test } from 'vitest'
import { DOCUMENT_ATTACHMENT, PICTURE_ATTACHMENT } from '../../testing'
import { getLinksRefetchInterval } from './get-links-refetch-interval'

const NOW = Date.parse('2026-12-23T10:00:00.000Z')

const MINUTE = 60 * 1000

function expiringIn(minutes: number) {
  const expiresAt = new Date(NOW + minutes * MINUTE).toISOString()

  return { ...PICTURE_ATTACHMENT, expiresAt }
}

describe('getLinksRefetchInterval', () => {
  test('asks again six minutes before the first link expires', () => {
    const attachments = [expiringIn(90), expiringIn(66)]

    expect(getLinksRefetchInterval(attachments, NOW)).toBe(60 * MINUTE)
  })

  test('waits a minute at least, also for a link that has expired', () => {
    expect(getLinksRefetchInterval([expiringIn(-5)], NOW)).toBe(MINUTE)
  })

  test('asks for nothing without links', () => {
    expect(getLinksRefetchInterval([], NOW)).toBe(false)
    expect(getLinksRefetchInterval(undefined, NOW)).toBe(false)
  })

  test('takes any attachment', () => {
    expect(getLinksRefetchInterval([DOCUMENT_ATTACHMENT], NOW)).not.toBe(false)
  })
})
