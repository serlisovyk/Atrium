import { describe, expect, test } from 'vitest'
import {
  addProjectGuestRequestSchema,
  projectGuestParamsSchema,
  projectGuestResponseSchema,
  projectGuestSchema,
  projectGuestsResponseSchema,
} from './project-guest.schemas'

const GUEST = {
  userId: 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12',
  name: 'Gus',
  avatarUrl: null,
  email: 'gus@example.com',
  addedAt: '2026-12-07T10:00:00.000Z',
}

describe('projectGuestSchema', () => {
  test('accepts a guest', () => {
    expect(projectGuestSchema.parse(GUEST)).toEqual(GUEST)
  })

  test.each([
    ['an id that is not a uuid', { userId: 'one' }],
    ['an email that is not one', { email: 'gus' }],
    ['a date that is not ISO', { addedAt: 'today' }],
  ])('rejects %s', (_label, change) => {
    expect(projectGuestSchema.safeParse({ ...GUEST, ...change }).success).toBe(false)
  })
})

describe('addProjectGuestRequestSchema', () => {
  test('accepts the id of a user', () => {
    expect(addProjectGuestRequestSchema.parse({ userId: GUEST.userId })).toEqual({
      userId: GUEST.userId,
    })
  })

  test.each([
    ['a missing id', {}],
    ['an id that is not a uuid', { userId: 'one' }],
  ])('rejects %s', (_label, body) => {
    expect(addProjectGuestRequestSchema.safeParse(body).success).toBe(false)
  })
})

describe('projectGuestParamsSchema', () => {
  test('accepts a slug, a key and a user id', () => {
    const params = { slug: 'my-team', key: 'WEB', userId: GUEST.userId }

    expect(projectGuestParamsSchema.parse(params)).toEqual(params)
  })

  test.each([
    ['a lowercase key', { slug: 'my-team', key: 'web', userId: GUEST.userId }],
    ['a user id that is not a uuid', { slug: 'my-team', key: 'WEB', userId: '1' }],
    ['a missing user id', { slug: 'my-team', key: 'WEB' }],
  ])('rejects %s', (_label, params) => {
    expect(projectGuestParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('project guest responses', () => {
  test('wraps one guest', () => {
    expect(projectGuestResponseSchema.parse({ guest: GUEST })).toEqual({
      guest: GUEST,
    })
  })

  test('wraps a list, possibly empty', () => {
    expect(
      projectGuestsResponseSchema.parse({ guests: [GUEST] }).guests,
    ).toHaveLength(1)
    expect(projectGuestsResponseSchema.parse({ guests: [] }).guests).toEqual([])
  })
})
