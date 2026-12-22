import { describe, expect, test } from 'vitest'
import { resolveRedirect } from './resolve-redirect'

describe('resolveRedirect', () => {
  test.each([
    ['/', '/'],
    ['/tasks', '/tasks'],
    ['/tasks?status=open#top', '/tasks?status=open#top'],
    ['/a/b/c', '/a/b/c'],
  ])('keeps the internal path %s', (value, expected) => {
    expect(resolveRedirect(value)).toBe(expected)
  })

  test.each([
    'https://example.com',
    'http://example.com/tasks',
    '//evil.com',
    '//evil.com/tasks',
    '/\\evil.com',
    '/\t/evil.com',
    '\\\\evil.com',
    'javascript:alert(1)',
    'tasks',
    '',
    ' /tasks',
    '/.//evil.example',
    '/a/..//evil.example',
    '/%2e//evil.example',
  ])('falls back to the home page for %j', (value) => {
    expect(resolveRedirect(value)).toBe('/')
  })

  test.each([undefined, null, 5, true, {}, ['/tasks']])(
    'falls back to the home page for the non-string %j',
    (value) => expect(resolveRedirect(value)).toBe('/'),
  )
})
