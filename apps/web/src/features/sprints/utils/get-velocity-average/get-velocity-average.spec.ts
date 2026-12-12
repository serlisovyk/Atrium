import { describe, expect, test } from 'vitest'
import type { VelocitySprint } from '@atrium/shared'
import { getVelocityAverage } from './get-velocity-average'

function toSprint(number: number, completedPoints: number): VelocitySprint {
  return {
    id: `d0000000-0000-4000-8000-00000000000${number}`,
    number,
    name: `Sprint ${number}`,
    startPoints: 10,
    completedPoints,
  }
}

describe('getVelocityAverage', () => {
  test('averages the completed points of the last three sprints', () => {
    const sprints = [
      toSprint(1, 100),
      toSprint(2, 4),
      toSprint(3, 5),
      toSprint(4, 9),
    ]

    expect(getVelocityAverage(sprints)).toBe(6)
  })

  test('averages fewer sprints when there are fewer', () => {
    expect(getVelocityAverage([toSprint(1, 3), toSprint(2, 6)])).toBe(4.5)
  })

  test('rounds to one decimal', () => {
    expect(
      getVelocityAverage([toSprint(1, 1), toSprint(2, 1), toSprint(3, 2)]),
    ).toBe(1.3)
  })

  test('is null without sprints', () => {
    expect(getVelocityAverage([])).toBeNull()
  })
})
