import { describe, expect, test } from 'vitest'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { normalizeScopes } from './normalize-scopes'

describe('normalizeScopes', () => {
  test('adds the read scope of an area whose write scope is checked', () => {
    expect(normalizeScopes([ACCESS_TOKEN_SCOPE.TASKS_WRITE])).toEqual([
      ACCESS_TOKEN_SCOPE.TASKS_WRITE,
      ACCESS_TOKEN_SCOPE.TASKS_READ,
    ])
  })

  test('adds nothing when the read scope is already there', () => {
    const scopes = [ACCESS_TOKEN_SCOPE.TASKS_READ, ACCESS_TOKEN_SCOPE.TASKS_WRITE]

    expect(normalizeScopes(scopes)).toEqual(scopes)
  })

  test('leaves a read scope alone', () => {
    expect(normalizeScopes([ACCESS_TOKEN_SCOPE.PROJECTS_READ])).toEqual([
      ACCESS_TOKEN_SCOPE.PROJECTS_READ,
    ])
  })

  test('works on every area on its own', () => {
    expect(
      normalizeScopes([
        ACCESS_TOKEN_SCOPE.ACCOUNT_WRITE,
        ACCESS_TOKEN_SCOPE.MEMBERS_WRITE,
        ACCESS_TOKEN_SCOPE.PROJECTS_READ,
      ]),
    ).toEqual([
      ACCESS_TOKEN_SCOPE.ACCOUNT_WRITE,
      ACCESS_TOKEN_SCOPE.MEMBERS_WRITE,
      ACCESS_TOKEN_SCOPE.PROJECTS_READ,
      ACCESS_TOKEN_SCOPE.ACCOUNT_READ,
      ACCESS_TOKEN_SCOPE.MEMBERS_READ,
    ])
  })

  test('is empty for no scopes', () => {
    expect(normalizeScopes([])).toEqual([])
  })
})
