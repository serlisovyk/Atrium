import { NotFoundException } from '@nestjs/common'
import { describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/workspaces'
import {
  getCurrentWorkspace,
  toSlugBase,
  toSlugCandidate,
} from '@modules/workspaces/workspaces/workspaces.utils'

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
    expect(toSlugCandidate('team', 1)).toBe('team')
  })

  test.each([
    [2, 'team-2'],
    [3, 'team-3'],
    [10, 'team-10'],
  ])('appends the attempt number: attempt %i is %s', (attempt, slug) => {
    expect(toSlugCandidate('team', attempt)).toBe(slug)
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

describe('getCurrentWorkspace', () => {
  test('answers the workspace the guard put on the request', () => {
    const context: WorkspaceContext = {
      workspace: { id: 'id', name: 'Team', slug: 'team', createdAt: new Date() },
      role: WORKSPACE_ROLE.OWNER,
    }

    expect(
      getCurrentWorkspace({ headers: {}, params: {}, workspace: context }),
    ).toBe(context)
  })

  test('answers 404 when the request has no workspace', () => {
    expect(() => getCurrentWorkspace({ headers: {}, params: {} })).toThrow(
      NotFoundException,
    )
  })
})
