import { describe, expect, test } from 'vitest'
import { SEARCH_LIMIT_DEFAULT, SEARCH_LIMIT_MAX } from '../constants'
import { searchQuerySchema, searchResponseSchema } from './search.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const TASK = {
  id: ID,
  number: 12,
  key: 'WEB-12',
  title: 'Fix the login form',
  status: { id: ID, name: 'In progress', color: 'blue', category: 'started' },
  project: { key: 'WEB', name: 'Website' },
  isArchived: false,
  fragment: [
    { text: 'Fix the ', isMatch: false },
    { text: 'login', isMatch: true },
    { text: ' form', isMatch: false },
  ],
}

const PROJECT = { id: ID, key: 'WEB', name: 'Website', isArchived: true }

describe('searchQuerySchema', () => {
  test('trims the text and takes the default limit', () => {
    expect(searchQuerySchema.parse({ q: '  логін ' })).toEqual({
      q: 'логін',
      limit: SEARCH_LIMIT_DEFAULT,
    })
  })

  test('reads the limit from a string', () => {
    expect(searchQuerySchema.parse({ q: 'ab', limit: '50' }).limit).toBe(
      SEARCH_LIMIT_MAX,
    )
  })

  test.each([
    ['no text', {}],
    ['an empty text', { q: '' }],
    ['spaces only', { q: '   ' }],
    ['one character', { q: 'a' }],
    ['one character with spaces', { q: ' a ' }],
    ['a text over 100 characters', { q: 'a'.repeat(101) }],
    ['a zero limit', { q: 'ab', limit: '0' }],
    ['a limit over the maximum', { q: 'ab', limit: String(SEARCH_LIMIT_MAX + 1) }],
    ['a fractional limit', { q: 'ab', limit: '2.5' }],
    ['a limit that is not a number', { q: 'ab', limit: 'many' }],
  ])('rejects %s', (_label, query) => {
    expect(searchQuerySchema.safeParse(query).success).toBe(false)
  })
})

describe('searchResponseSchema', () => {
  test('holds the found tasks and projects', () => {
    const body = { tasks: [TASK], projects: [PROJECT] }

    expect(searchResponseSchema.parse(body)).toEqual(body)
  })

  test('accepts two empty groups and an empty fragment', () => {
    const body = { tasks: [{ ...TASK, fragment: [] }], projects: [] }

    expect(searchResponseSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['no projects group', { tasks: [] }],
    [
      'a task without the archive flag',
      { tasks: [{ ...TASK, isArchived: undefined }], projects: [] },
    ],
    [
      'a fragment piece without text',
      { tasks: [{ ...TASK, fragment: [{ isMatch: true }] }], projects: [] },
    ],
    [
      'a project with a bad key',
      { tasks: [], projects: [{ ...PROJECT, key: 'web' }] },
    ],
  ])('rejects %s', (_label, body) => {
    expect(searchResponseSchema.safeParse(body).success).toBe(false)
  })
})
