import { describe, expect, test } from 'vitest'
import { splitByQuery } from './split-by-query'

describe('splitByQuery', () => {
  test('marks every occurrence', () => {
    expect(splitByQuery('banana', 'an')).toEqual([
      { text: 'b', isMatch: false },
      { text: 'an', isMatch: true },
      { text: 'an', isMatch: true },
      { text: 'a', isMatch: false },
    ])
  })

  test('ignores the case and keeps the original text', () => {
    expect(splitByQuery('Ada ada', 'ADA')).toEqual([
      { text: 'Ada', isMatch: true },
      { text: ' ', isMatch: false },
      { text: 'ada', isMatch: true },
    ])
  })

  test('matches Cyrillic regardless of the case', () => {
    expect(splitByQuery('Олена', 'ОЛ')).toEqual([
      { text: 'Ол', isMatch: true },
      { text: 'ена', isMatch: false },
    ])
  })

  test.each([
    ['a.b axb', 'a.b', 'a.b'],
    ['a+b aab', 'a+b', 'a+b'],
    ['f(x) fx', '(x', '(x'],
  ])('treats %s with %s as literal text', (text, query, match) => {
    const matches = splitByQuery(text, query).filter(({ isMatch }) => isMatch)

    expect(matches).toEqual([{ text: match, isMatch: true }])
  })

  test('returns the whole text for an empty query', () => {
    expect(splitByQuery('Ada', '')).toEqual([{ text: 'Ada', isMatch: false }])
  })

  test('returns the whole text for a query of spaces', () => {
    expect(splitByQuery('Ada Lovelace', '   ')).toEqual([
      { text: 'Ada Lovelace', isMatch: false },
    ])
  })

  test('trims the query before matching', () => {
    expect(splitByQuery('Ada Lovelace', ' ada ')).toEqual([
      { text: 'Ada', isMatch: true },
      { text: ' Lovelace', isMatch: false },
    ])
  })

  test('returns nothing for an empty text', () => {
    expect(splitByQuery('', 'ada')).toEqual([])
  })
})
