import { describe, expect, test } from 'vitest'
import { toValueOn } from '@shared/utils'

interface Step {
  day: string
  value: string | null
}

const toValue = ({ value }: Step) => value

describe('toValueOn', () => {
  test('is the initial value when no step came yet', () => {
    expect(toValueOn('start', [], '2026-12-01', toValue)).toBe('start')
    expect(
      toValueOn(
        'start',
        [{ day: '2026-12-10', value: 'later' }],
        '2026-12-09',
        toValue,
      ),
    ).toBe('start')
  })

  test('takes the value of a step on its own day and keeps it after', () => {
    const steps = [{ day: '2026-12-10', value: 'first' }]

    expect(toValueOn('start', steps, '2026-12-10', toValue)).toBe('first')
    expect(toValueOn('start', steps, '2026-12-20', toValue)).toBe('first')
  })

  test('follows a value that went away and came back', () => {
    const steps = [
      { day: '2026-12-15', value: null },
      { day: '2026-12-17', value: 'start' },
    ]

    expect(
      toValueOn<string | null, Step>('start', steps, '2026-12-14', toValue),
    ).toBe('start')
    expect(toValueOn('start', steps, '2026-12-16', toValue)).toBeNull()
    expect(toValueOn('start', steps, '2026-12-17', toValue)).toBe('start')
  })
})
