import { describe, expect, test } from 'vitest'
import { toTaskTemplateRequest } from './to-task-template-request'

const VALUES = {
  name: 'Баг',
  titlePrefix: '',
  description: '',
  labelIds: [],
  priority: 'none' as const,
  estimate: '',
  points: '',
}

describe('toTaskTemplateRequest', () => {
  test('turns the empty estimate and points into null', () => {
    expect(toTaskTemplateRequest(VALUES)).toEqual({
      name: 'Баг',
      titlePrefix: '',
      description: '',
      labelIds: [],
      priority: 'none',
      estimateMinutes: null,
      points: null,
    })
  })

  test('reads the estimate in minutes and the points as a number', () => {
    expect(
      toTaskTemplateRequest({ ...VALUES, estimate: '1г 30хв', points: '5' }),
    ).toMatchObject({ estimateMinutes: 90, points: 5 })
  })
})
