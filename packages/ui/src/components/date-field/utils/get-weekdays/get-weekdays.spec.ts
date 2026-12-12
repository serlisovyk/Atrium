import { describe, expect, test } from 'vitest'
import { getWeekdays } from './get-weekdays'

describe('getWeekdays', () => {
  test('starts on Monday in English', () => {
    expect(getWeekdays('en').map(({ short }) => short)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ])
  })

  test('starts on Monday in Ukrainian, with the full names too', () => {
    const weekdays = getWeekdays('uk')

    expect(weekdays[0]).toEqual({ short: 'пн', long: 'понеділок' })
    expect(weekdays[6]).toEqual({ short: 'нд', long: 'неділя' })
  })
})
