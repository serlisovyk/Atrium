import { describe, expect, test } from 'vitest'
import { toEstimateAndPointsValues } from './to-estimate-and-points-values'

const UNITS = { hours: 'г', minutes: 'хв' }

describe('toEstimateAndPointsValues', () => {
  test('writes the estimate in the units and the points as text', () => {
    expect(
      toEstimateAndPointsValues({ estimateMinutes: 90, points: 5 }, UNITS),
    ).toEqual({ estimate: '1г 30хв', points: '5' })
  })

  test('turns a missing estimate and missing points into empty strings', () => {
    expect(
      toEstimateAndPointsValues({ estimateMinutes: null, points: null }, UNITS),
    ).toEqual({ estimate: '', points: '' })
  })

  test('keeps a zero as a value, not as a missing one', () => {
    expect(
      toEstimateAndPointsValues({ estimateMinutes: 0, points: null }, UNITS),
    ).toEqual({ estimate: '0хв', points: '' })
  })
})
