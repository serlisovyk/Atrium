import { describe, expect, test } from 'vitest'
import { LANGUAGES } from '@/users/constants'
import { DEFAULT_STATUSES } from './status.constants'

function describeShape({ color, category }: { color: string; category: string }) {
  return { color, category }
}

describe('DEFAULT_STATUSES', () => {
  test('has a set of six statuses for every language', () => {
    expect(Object.keys(DEFAULT_STATUSES).toSorted()).toEqual(LANGUAGES.toSorted())

    for (const language of LANGUAGES) {
      expect(DEFAULT_STATUSES[language]).toHaveLength(6)
    }
  })

  test('has the same colors, categories and order in every language', () => {
    expect(DEFAULT_STATUSES.uk.map(describeShape)).toEqual(
      DEFAULT_STATUSES.en.map(describeShape),
    )
  })
})
