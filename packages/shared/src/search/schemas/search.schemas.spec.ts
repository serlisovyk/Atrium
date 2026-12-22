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

const PROJECT = {
  id: ID,
  key: 'WEB',
  name: 'Website',
  iconUrl: null,
  isArchived: true,
}

const COMMENT = {
  id: ID,
  author: { id: ID, name: 'Ada', avatarUrl: null },
  createdAt: '2026-12-16T10:00:00.000Z',
  task: { number: 12, key: 'WEB-12', title: 'Fix the login form' },
  project: { key: 'WEB', name: 'Website' },
  isArchived: false,
  fragment: [
    { text: 'We decided to use ', isMatch: false },
    { text: 'OAuth', isMatch: true },
  ],
}

describe('searchQuerySchema', () => {
  test('trims the text and takes the default limit', () => {
    expect(searchQuerySchema.parse({ searchTerm: '  логін ' })).toEqual({
      searchTerm: 'логін',
      limit: SEARCH_LIMIT_DEFAULT,
    })
  })

  test('reads the limit from a string', () => {
    expect(searchQuerySchema.parse({ searchTerm: 'ab', limit: '50' }).limit).toBe(
      SEARCH_LIMIT_MAX,
    )
  })

  test.each([
    ['no text', {}],
    ['an empty text', { searchTerm: '' }],
    ['spaces only', { searchTerm: '   ' }],
    ['one character', { searchTerm: 'a' }],
    ['one character with spaces', { searchTerm: ' a ' }],
    ['a text over 100 characters', { searchTerm: 'a'.repeat(101) }],
    ['a zero limit', { searchTerm: 'ab', limit: '0' }],
    [
      'a limit over the maximum',
      { searchTerm: 'ab', limit: String(SEARCH_LIMIT_MAX + 1) },
    ],
    ['a fractional limit', { searchTerm: 'ab', limit: '2.5' }],
    ['a limit that is not a number', { searchTerm: 'ab', limit: 'many' }],
  ])('rejects %s', (_label, query) => {
    expect(searchQuerySchema.safeParse(query).success).toBe(false)
  })
})

describe('searchResponseSchema', () => {
  test('holds the found tasks, projects and comments', () => {
    const body = { tasks: [TASK], projects: [PROJECT], comments: [COMMENT] }

    expect(searchResponseSchema.parse(body)).toEqual(body)
  })

  test('accepts empty groups, an empty fragment and a comment without an author', () => {
    const body = {
      tasks: [{ ...TASK, fragment: [] }],
      projects: [],
      comments: [{ ...COMMENT, author: null }],
    }

    expect(searchResponseSchema.parse(body)).toEqual(body)
  })

  test.each([
    ['no projects group', { tasks: [], comments: [] }],
    ['no comments group', { tasks: [], projects: [] }],
    [
      'a comment without a task',
      { tasks: [], projects: [], comments: [{ ...COMMENT, task: undefined }] },
    ],
    [
      'a comment with a bad time',
      { tasks: [], projects: [], comments: [{ ...COMMENT, createdAt: 'today' }] },
    ],
    [
      'a task without the archive flag',
      {
        tasks: [{ ...TASK, isArchived: undefined }],
        projects: [],
        comments: [],
      },
    ],
    [
      'a fragment piece without text',
      {
        tasks: [{ ...TASK, fragment: [{ isMatch: true }] }],
        projects: [],
        comments: [],
      },
    ],
    [
      'a project with a bad key',
      { tasks: [], projects: [{ ...PROJECT, key: 'web' }], comments: [] },
    ],
  ])('rejects %s', (_label, body) => {
    expect(searchResponseSchema.safeParse(body).success).toBe(false)
  })
})
