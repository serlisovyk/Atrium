import { describe, expect, test } from 'vitest'
import { SPRINT_GOAL_MAX_LENGTH, SPRINT_NAME_MAX_LENGTH } from '../constants'
import {
  completeSprintRequestSchema,
  createSprintRequestSchema,
  sprintParamsSchema,
  sprintResponseSchema,
  sprintSchema,
  sprintsResponseSchema,
  updateSprintRequestSchema,
} from './sprint.schemas'

const SPRINT_ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

const SPRINT = {
  id: SPRINT_ID,
  number: 1,
  name: 'Sprint 1',
  goal: 'Ship the footer',
  startDate: '2026-12-14',
  endDate: '2026-12-28',
  state: 'planned',
  startPoints: null,
  completedPoints: null,
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
}

describe('sprintSchema', () => {
  test('accepts a planned sprint without dates', () => {
    const sprint = { ...SPRINT, startDate: null, endDate: null }

    expect(sprintSchema.parse(sprint)).toEqual(sprint)
  })

  test('accepts a completed sprint with its points', () => {
    const sprint = {
      ...SPRINT,
      state: 'completed',
      startPoints: 13,
      completedPoints: 8,
    }

    expect(sprintSchema.parse(sprint)).toEqual(sprint)
  })

  test.each([
    ['an id that is not a uuid', { id: 'one' }],
    ['a zero number', { number: 0 }],
    ['an unknown state', { state: 'paused' }],
    ['a date with a time', { startDate: '2026-12-14T10:00:00.000Z' }],
    ['fractional points', { startPoints: 2.5 }],
    ['a missing goal', { goal: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(sprintSchema.safeParse({ ...SPRINT, ...change }).success).toBe(false)
  })
})

describe('createSprintRequestSchema', () => {
  test('defaults the goal and the dates, and leaves the name out', () => {
    expect(createSprintRequestSchema.parse({})).toEqual({
      goal: '',
      startDate: null,
      endDate: null,
    })
  })

  test('accepts every field and trims the text', () => {
    const body = {
      name: '  Launch  ',
      goal: '  Ship it  ',
      startDate: '2026-12-14',
      endDate: '2026-12-14',
    }

    expect(createSprintRequestSchema.parse(body)).toEqual({
      ...body,
      name: 'Launch',
      goal: 'Ship it',
    })
  })

  test('accepts the longest name and goal', () => {
    const result = createSprintRequestSchema.safeParse({
      name: 'n'.repeat(SPRINT_NAME_MAX_LENGTH),
      goal: 'g'.repeat(SPRINT_GOAL_MAX_LENGTH),
    })

    expect(result.success).toBe(true)
  })

  test.each([
    ['a blank name', { name: '   ' }],
    ['a name over the limit', { name: 'n'.repeat(SPRINT_NAME_MAX_LENGTH + 1) }],
    ['a goal over the limit', { goal: 'g'.repeat(SPRINT_GOAL_MAX_LENGTH + 1) }],
    ['a date that is not a date', { startDate: 'soon' }],
    ['an end before the start', { startDate: '2026-12-15', endDate: '2026-12-14' }],
  ])('rejects %s', (_label, body) => {
    expect(createSprintRequestSchema.safeParse(body).success).toBe(false)
  })

  test('blames the end date when it is before the start', () => {
    const result = createSprintRequestSchema.safeParse({
      startDate: '2026-12-15',
      endDate: '2026-12-14',
    })

    expect(result.error?.issues[0]?.path).toEqual(['endDate'])
  })

  test('drops the fields a client may not send', () => {
    const parsed = createSprintRequestSchema.parse({
      id: SPRINT_ID,
      number: 9,
      state: 'active',
      startPoints: 5,
    })

    expect(Object.keys(parsed).toSorted()).toEqual(['endDate', 'goal', 'startDate'])
  })
})

describe('updateSprintRequestSchema', () => {
  test.each([
    { name: 'Renamed' },
    { goal: '' },
    { startDate: null },
    { endDate: '2026-12-28' },
    { name: 'Renamed', goal: 'New goal', startDate: '2026-12-14' },
  ])('accepts %j', (body) => {
    expect(updateSprintRequestSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['an empty body', {}],
    ['only fields a client may not send', { state: 'active' }],
    ['a blank name', { name: ' ' }],
    ['an end before the start', { startDate: '2026-12-15', endDate: '2026-12-14' }],
  ])('rejects %s', (_label, body) => {
    expect(updateSprintRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('completeSprintRequestSchema', () => {
  test('moves the open tasks to the backlog by default', () => {
    expect(completeSprintRequestSchema.parse({})).toEqual({ moveTo: null })
  })

  test('accepts the id of a sprint to move them to', () => {
    expect(completeSprintRequestSchema.parse({ moveTo: SPRINT_ID })).toEqual({
      moveTo: SPRINT_ID,
    })
  })

  test('rejects a sprint id that is not a uuid', () => {
    expect(completeSprintRequestSchema.safeParse({ moveTo: 'two' }).success).toBe(
      false,
    )
  })
})

describe('sprintParamsSchema', () => {
  test('accepts a slug, a key and an id', () => {
    const params = { slug: 'my-team', key: 'WEB', id: SPRINT_ID }

    expect(sprintParamsSchema.parse(params)).toEqual(params)
  })

  test('rejects an id that is not a uuid', () => {
    const params = { slug: 'my-team', key: 'WEB', id: 'one' }

    expect(sprintParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('the response schemas', () => {
  test('wrap one sprint and a list of sprints', () => {
    expect(sprintResponseSchema.parse({ sprint: SPRINT })).toEqual({
      sprint: SPRINT,
    })
    expect(sprintsResponseSchema.parse({ sprints: [SPRINT] })).toEqual({
      sprints: [SPRINT],
    })
  })
})
