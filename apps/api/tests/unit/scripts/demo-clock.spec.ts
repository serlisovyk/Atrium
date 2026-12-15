import { describe, expect, test } from 'vitest'
import { MS_PER_DAY, MS_PER_HOUR } from '@shared/constants'
import { DemoClock } from '@scripts/demo'

const TODAY = new Date('2026-12-15T00:00:00.000Z')

const NINE_AM = 9 * MS_PER_HOUR

describe('DemoClock', () => {
  test('keeps one real window for each virtual moment, one after another', async () => {
    const clock = new DemoClock(TODAY)

    await clock.at(-10)
    await clock.at(-9, 14, 30)

    const windows = await clock.finish()

    expect(windows.map(({ virtual }) => virtual.getTime())).toEqual([
      TODAY.getTime() - 10 * MS_PER_DAY + NINE_AM,
      TODAY.getTime() - 9 * MS_PER_DAY + 14.5 * MS_PER_HOUR,
    ])

    const edges = windows.flatMap(({ start, end }) => [
      start.getTime(),
      end.getTime(),
    ])

    expect(edges).toEqual(edges.toSorted((first, second) => first - second))
    expect(new Set(edges).size).toBe(4)
  })

  test('names a day as a date', () => {
    const clock = new DemoClock(TODAY)

    expect(clock.dateOf(-2)).toBe('2026-12-13')
    expect(clock.dateOf(0)).toBe('2026-12-15')
    expect(clock.dateOf(6)).toBe('2026-12-21')
  })

  test('refuses a moment that is not in the past', async () => {
    const clock = new DemoClock(new Date(Date.now() - 60_000))

    await expect(clock.at(1)).rejects.toThrow(/future/)
  })
})
