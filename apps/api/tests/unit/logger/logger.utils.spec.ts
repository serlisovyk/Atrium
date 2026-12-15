import { describe, expect, test } from 'vitest'
import { toLoggedPath, toLogLevel } from '@common/logger/logger.utils'

const TOKEN = 'Zm9vYmFyLXRva2Vu'

describe('toLoggedPath', () => {
  test('drops the query string', () => {
    expect(toLoggedPath('/api/v1/workspaces?searchTerm=secret&page=2')).toBe(
      '/api/v1/workspaces',
    )
  })

  test.each([
    [`/api/v1/invites/${TOKEN}`, '/api/v1/invites/[redacted]'],
    [`/api/v1/invites/${TOKEN}?x=1`, '/api/v1/invites/[redacted]'],
    [`/api/v1/invites/${TOKEN}/join`, '/api/v1/invites/[redacted]/join'],
    [`/api/v1/password-reset/${TOKEN}`, '/api/v1/password-reset/[redacted]'],
  ])('hides the token of %s', (path, expected) => {
    expect(toLoggedPath(path)).toBe(expected)
  })

  test('keeps the path of a workspace invite list', () => {
    expect(toLoggedPath('/api/v1/workspaces/team/invites')).toBe(
      '/api/v1/workspaces/team/invites',
    )
  })

  test('is empty for no url', () => {
    expect(toLoggedPath(undefined)).toBe('')
  })
})

describe('toLogLevel', () => {
  test.each([
    [200, '/api/v1/tasks', 'info'],
    [302, '/api/v1/tasks', 'info'],
    [404, '/api/v1/tasks', 'warn'],
    [429, '/api/v1/auth/login', 'warn'],
    [500, '/api/v1/tasks', 'error'],
    [200, '/api/v1/health', 'debug'],
    [503, '/api/v1/health', 'error'],
  ])('answers %s on %s with %s', (statusCode, path, level) => {
    expect(toLogLevel(statusCode, path)).toBe(level)
  })
})
