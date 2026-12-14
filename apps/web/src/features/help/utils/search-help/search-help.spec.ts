import { describe, expect, test } from 'vitest'
import type { HelpSearchSection } from '../../types'
import { searchHelp } from './search-help'

const SECTIONS: HelpSearchSection[] = [
  {
    id: 'start',
    title: 'Початок роботи',
    headings: ['Створіть проєкт', 'Запросіть людей'],
  },
  { id: 'board', title: 'Дошка', headings: ['Рух карток', 'Статуси'] },
]

describe('searchHelp', () => {
  test('keeps every section, with no headings, for an empty query', () => {
    expect(searchHelp(SECTIONS, '  ')).toEqual([
      { id: 'start', headings: [] },
      { id: 'board', headings: [] },
    ])
  })

  test('matches a title ignoring case', () => {
    expect(searchHelp(SECTIONS, 'дОШ')).toEqual([{ id: 'board', headings: [] }])
  })

  test('matches a subheading and lists only the headings that match', () => {
    expect(searchHelp(SECTIONS, 'проєкт')).toEqual([
      { id: 'start', headings: ['Створіть проєкт'] },
    ])
  })

  test('returns nothing when no title or heading matches', () => {
    expect(searchHelp(SECTIONS, 'календар')).toEqual([])
  })
})
