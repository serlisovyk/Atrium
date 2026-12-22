import { describe, expect, test } from 'vitest'
import {
  projectMemberSchema,
  projectMembersQuerySchema,
  projectMembersResponseSchema,
} from './project-member.schemas'

const MEMBER = {
  userId: 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12',
  name: 'Olena',
  avatarUrl: null,
  email: 'olena@example.com',
  role: 'member',
}

describe('projectMemberSchema', () => {
  test('accepts a member of the project', () => {
    expect(projectMemberSchema.parse(MEMBER)).toEqual(MEMBER)
  })

  test('accepts every role of the workspace', () => {
    for (const role of ['owner', 'admin', 'member', 'guest']) {
      expect(projectMemberSchema.safeParse({ ...MEMBER, role }).success).toBe(true)
    }
  })

  test.each([
    ['an id that is not a uuid', { userId: 'one' }],
    ['an email that is not one', { email: 'olena' }],
    ['a role that does not exist', { role: 'boss' }],
  ])('rejects %s', (_label, change) => {
    expect(projectMemberSchema.safeParse({ ...MEMBER, ...change }).success).toBe(
      false,
    )
  })

  test('drops what the answer must not carry', () => {
    const parsed = projectMemberSchema.parse({
      ...MEMBER,
      joinedAt: '2026-12-07T10:00:00.000Z',
      passwordHash: 'secret',
    })

    expect(parsed).toEqual(MEMBER)
  })
})

describe('projectMembersQuerySchema', () => {
  test('allows no query and takes the default page size', () => {
    expect(projectMembersQuerySchema.parse({})).toEqual({ pageSize: 20 })
  })

  test('reads a cursor and a page size', () => {
    const cursor = MEMBER.userId

    expect(projectMembersQuerySchema.parse({ cursor, pageSize: '50' })).toEqual({
      cursor,
      pageSize: 50,
    })
  })

  test.each([
    [{ cursor: 'one' }],
    [{ pageSize: '0' }],
    [{ pageSize: '51' }],
    [{ pageSize: 'x' }],
  ])('rejects %j', (value) => {
    expect(projectMembersQuerySchema.safeParse(value).success).toBe(false)
  })

  test('trims the query', () => {
    expect(projectMembersQuerySchema.parse({ query: '  ole ' })).toEqual({
      query: 'ole',
      pageSize: 20,
    })
  })

  test('accepts a query of exactly 100 characters', () => {
    const query = 'a'.repeat(100)

    expect(projectMembersQuerySchema.parse({ query })).toEqual({
      query,
      pageSize: 20,
    })
  })

  test.each([[{ query: 'a'.repeat(101) }], [{ query: 7 }]])(
    'rejects %j',
    (value) => {
      expect(projectMembersQuerySchema.safeParse(value).success).toBe(false)
    },
  )
})

describe('projectMembersResponseSchema', () => {
  test('accepts a list and an empty list', () => {
    expect(
      projectMembersResponseSchema.parse({ members: [MEMBER], nextCursor: null }),
    ).toEqual({ members: [MEMBER], nextCursor: null })
    expect(
      projectMembersResponseSchema.parse({ members: [], nextCursor: null }),
    ).toEqual({ members: [], nextCursor: null })
  })

  test('carries the cursor of the next page', () => {
    const nextCursor = MEMBER.userId

    expect(
      projectMembersResponseSchema.parse({ members: [MEMBER], nextCursor })
        .nextCursor,
    ).toBe(nextCursor)
  })

  test('rejects an answer without the list', () => {
    expect(projectMembersResponseSchema.safeParse({}).success).toBe(false)
    expect(projectMembersResponseSchema.safeParse({ members: [] }).success).toBe(
      false,
    )
  })
})
