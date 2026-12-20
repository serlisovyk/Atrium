import { describe, expect, test } from 'vitest'
import {
  HEADLINE_MATCH_START,
  HEADLINE_MATCH_END,
} from '@modules/tracker/search/search.constants'
import { parseSearchQuery, toFragment } from '@modules/tracker/search/search.utils'
import { PROJECT_KEY } from '@tests/support/constants'

describe('parseSearchQuery', () => {
  test('makes a prefix of every word and joins them with and', () => {
    expect(parseSearchQuery('логін  Форма').tsQuery).toBe('логін:* & Форма:*')
  })

  test('splits on every character that is not a letter or a digit', () => {
    expect(parseSearchQuery("fix: п'ятниця, v2.1!").tsQuery).toBe(
      'fix:* & п:* & ятниця:* & v2:* & 1:*',
    )
  })

  test('keeps the first ten words only', () => {
    const words = Array.from({ length: 12 }, (_, index) => `w${index}`)

    expect(parseSearchQuery(words.join(' ')).tsQuery?.split(' & ')).toHaveLength(10)
  })

  test.each(['--', '!? ', '_ _'])(
    'has no query for %j: it holds no word',
    (text) => {
      expect(parseSearchQuery(text).tsQuery).toBeNull()
    },
  )

  test('leaves no tsquery operator in a hostile text', () => {
    const { tsQuery } = parseSearchQuery(`'a' | !b & (c <-> d) :* \\ ; DROP`)

    expect(tsQuery).toBe('a:* & b:* & c:* & d:* & DROP:*')
  })

  test.each([
    ['WEB-12', { projectKey: PROJECT_KEY, number: 12 }],
    ['web-12', { projectKey: PROJECT_KEY, number: 12 }],
    ['Ab-9', { projectKey: 'AB', number: 9 }],
  ])('reads %s as a task key', (text, taskKey) => {
    expect(parseSearchQuery(text).taskKey).toEqual(taskKey)
  })

  test.each([
    PROJECT_KEY,
    'WEB-0',
    'WEB-012',
    'W-1',
    'TOOLONG-1',
    'WEB-12 login',
    'WEB-2147483648',
    'ВЕБ-12',
  ])('does not read %s as a task key', (text) => {
    expect(parseSearchQuery(text).taskKey).toBeNull()
  })

  test('keeps the text as it was given', () => {
    expect(parseSearchQuery('логін').text).toBe('логін')
  })
})

describe('toFragment', () => {
  const wrap = (text: string) =>
    `${HEADLINE_MATCH_START}${text}${HEADLINE_MATCH_END}`

  test('cuts a headline into plain and matched pieces', () => {
    expect(toFragment(`Fix the ${wrap('login')} form`)).toEqual([
      { text: 'Fix the ', isMatch: false },
      { text: 'login', isMatch: true },
      { text: ' form', isMatch: false },
    ])
  })

  test('starts and ends with a match', () => {
    expect(toFragment(`${wrap('a')} and ${wrap('b')}`)).toEqual([
      { text: 'a', isMatch: true },
      { text: ' and ', isMatch: false },
      { text: 'b', isMatch: true },
    ])
  })

  test('returns one plain piece for a text without a match', () => {
    expect(toFragment('Nothing here')).toEqual([
      { text: 'Nothing here', isMatch: false },
    ])
  })

  test('returns no piece for an empty headline', () => {
    expect(toFragment('')).toEqual([])
  })

  test('keeps markup of the text as plain text', () => {
    expect(toFragment(`<b>${wrap('x')}</b>`)).toEqual([
      { text: '<b>', isMatch: false },
      { text: 'x', isMatch: true },
      { text: '</b>', isMatch: false },
    ])
  })
})
