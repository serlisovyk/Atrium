import { describe, expect, test } from 'vitest'
import { FOOTER_TASK } from '../../testing'
import { getExpectedUpdatedAt } from './get-expected-updated-at'

const SEEN_AT = '2020-01-01T00:00:00.000Z'

describe('getExpectedUpdatedAt', () => {
  test('takes the version of the cache while it holds the text the person saw', () => {
    const base = {
      field: 'title',
      text: ` ${FOOTER_TASK.title} `,
      updatedAt: SEEN_AT,
    } as const

    expect(getExpectedUpdatedAt(FOOTER_TASK, base)).toBe(FOOTER_TASK.updatedAt)
  })

  test('keeps the seen version once the text in the cache is another one', () => {
    const base = { field: 'title', text: 'Older title', updatedAt: SEEN_AT } as const

    expect(getExpectedUpdatedAt(FOOTER_TASK, base)).toBe(SEEN_AT)
  })

  test('keeps the seen version of a task the cache does not hold', () => {
    const base = { field: 'description', text: '', updatedAt: SEEN_AT } as const

    expect(getExpectedUpdatedAt(undefined, base)).toBe(SEEN_AT)
  })
})
