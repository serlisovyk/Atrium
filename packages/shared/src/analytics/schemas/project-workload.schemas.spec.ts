import { describe, expect, test } from 'vitest'
import { projectWorkloadResponseSchema } from './project-workload.schemas'

const ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const COUNTS = {
  openTasks: 3,
  openEstimateMinutes: 180,
  overdueTasks: 1,
  closedTasks: 2,
}

const WORKLOAD = {
  period: { from: '2026-10-19', to: '2026-12-11', weeks: 8, timeZone: 'UTC' },
  people: [
    { userId: ID, name: 'Owen', avatarUrl: null, ...COUNTS, loggedMinutes: 90 },
  ],
  unassigned: COUNTS,
}

describe('projectWorkloadResponseSchema', () => {
  test('accepts a workload with a person and the unassigned row', () => {
    const result = projectWorkloadResponseSchema.safeParse({ workload: WORKLOAD })

    expect(result.success).toBe(true)
  })

  test('accepts a person whose account no longer exists', () => {
    const person = { ...WORKLOAD.people[0], name: null }

    const result = projectWorkloadResponseSchema.safeParse({
      workload: { ...WORKLOAD, people: [person] },
    })

    expect(result.success).toBe(true)
  })

  test('accepts an empty list of people', () => {
    const result = projectWorkloadResponseSchema.safeParse({
      workload: { ...WORKLOAD, people: [] },
    })

    expect(result.success).toBe(true)
  })

  test('rejects a negative count', () => {
    const person = { ...WORKLOAD.people[0], overdueTasks: -1 }

    const result = projectWorkloadResponseSchema.safeParse({
      workload: { ...WORKLOAD, people: [person] },
    })

    expect(result.success).toBe(false)
  })

  test('rejects a person without an id', () => {
    const person = { ...WORKLOAD.people[0], userId: null }

    const result = projectWorkloadResponseSchema.safeParse({
      workload: { ...WORKLOAD, people: [person] },
    })

    expect(result.success).toBe(false)
  })
})
