import { describe, expect, test } from 'vitest'
import { parseAnalyticsSearch } from './parse-analytics-search'

describe('parseAnalyticsSearch', () => {
  test.each([4, 26])('keeps %i weeks, a number or a string', (weeks) => {
    expect(parseAnalyticsSearch({ weeks })).toEqual({ weeks })
    expect(parseAnalyticsSearch({ weeks: String(weeks) })).toEqual({ weeks })
  })

  test('drops the default, it is never written to the address', () => {
    expect(parseAnalyticsSearch({ weeks: 8 })).toEqual({ weeks: undefined })
  })

  test.each([5, 0, 27, -4, 'abc', '', null, true, [4], { weeks: 4 }])(
    'drops %j, which is not a period',
    (weeks) => {
      expect(parseAnalyticsSearch({ weeks })).toEqual({ weeks: undefined })
    },
  )

  test('ignores every other param', () => {
    expect(parseAnalyticsSearch({ view: 'board', weeks: 4 })).toEqual({ weeks: 4 })
  })

  test('reads a search without weeks', () => {
    expect(parseAnalyticsSearch({})).toEqual({ weeks: undefined })
  })
})
