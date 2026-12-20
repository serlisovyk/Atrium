import { describe, expect, test } from 'vitest'
import {
  toSlugBase,
  toSlugCandidate,
  toSlugCandidates,
} from '@modules/workspaces/workspaces/workspaces.utils'
import { TEAM_SLUG } from '@tests/support/constants'

describe('toSlugBase', () => {
  test('builds the slug from a Ukrainian name', () => {
    expect(toSlugBase('Мій простір')).toBe('mii-prostir')
  })

  test.each([
    ['only punctuation', '!!!'],
    ['an emoji', '😀'],
    ['an empty name', ''],
    ['two characters', 'Я'],
  ])('falls back to the default slug for %s', (_label, name) => {
    expect(toSlugBase(name)).toBe('workspace')
  })
})

describe('toSlugCandidate', () => {
  test('is the base itself on the first attempt', () => {
    expect(toSlugCandidate(TEAM_SLUG, 1)).toBe(TEAM_SLUG)
  })

  test.each([
    [2, 'team-2'],
    [3, 'team-3'],
    [10, 'team-10'],
  ])('appends the attempt number: attempt %i is %s', (attempt, slug) => {
    expect(toSlugCandidate(TEAM_SLUG, attempt)).toBe(slug)
  })

  test('cuts the base so that the suffix fits in 48 characters', () => {
    const candidate = toSlugCandidate('a'.repeat(48), 12)

    expect(candidate).toBe(`${'a'.repeat(45)}-12`)
    expect(candidate).toHaveLength(48)
  })

  test('drops the hyphen of the base that the cut leaves at the end', () => {
    const base = `${'a'.repeat(45)}-bc`

    expect(toSlugCandidate(base, 2)).toBe(`${'a'.repeat(45)}-2`)
  })
})

describe('toSlugCandidates', () => {
  test('lists the base first and then the numbered slugs up to the last attempt', () => {
    const candidates = toSlugCandidates(TEAM_SLUG)

    expect(candidates).toHaveLength(100)
    expect(candidates.slice(0, 3)).toEqual([TEAM_SLUG, 'team-2', 'team-3'])
    expect(candidates.at(-1)).toBe('team-100')
  })
})
