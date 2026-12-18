import type { IncomingMessage, ServerResponse } from 'node:http'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { loggedRequestUrlSchema } from '@common/logger/logger.schema'
import {
  createPathRules,
  readRequestPath,
  readRequestProps,
  toLoggedPath,
  toRequestLogLevel,
  toRequestMessage,
} from '@common/logger/logger.utils'

const TOKEN = 'Zm9vYmFyLXRva2Vu'

const RULES = createPathRules({
  secretSegments: ['invites', 'password-reset'],
  quietPaths: ['/api/v1/health'],
})

function requestOf(fields: object): IncomingMessage {
  return fields as IncomingMessage
}

function responseOf(statusCode: number): ServerResponse {
  return { statusCode } as unknown as ServerResponse
}

describe('toLoggedPath', () => {
  test('drops the query string', () => {
    expect(toLoggedPath('/api/v1/workspaces?searchTerm=secret&page=2', RULES)).toBe(
      '/api/v1/workspaces',
    )
  })

  test.each([
    [`/api/v1/invites/${TOKEN}`, '/api/v1/invites/[redacted]'],
    [`/api/v1/invites/${TOKEN}?x=1`, '/api/v1/invites/[redacted]'],
    [`/api/v1/invites/${TOKEN}/join`, '/api/v1/invites/[redacted]/join'],
    [`/api/v1/password-reset/${TOKEN}`, '/api/v1/password-reset/[redacted]'],
  ])('hides the token of %s', (path, expected) => {
    expect(toLoggedPath(path, RULES)).toBe(expected)
  })

  test('keeps the path of a workspace invite list', () => {
    expect(toLoggedPath('/api/v1/workspaces/team/invites', RULES)).toBe(
      '/api/v1/workspaces/team/invites',
    )
  })

  test('is empty for no url', () => {
    expect(toLoggedPath(undefined, RULES)).toBe('')
  })
})

describe('toRequestLogLevel', () => {
  test.each([
    [200, '/api/v1/tasks', 'info'],
    [302, '/api/v1/tasks', 'info'],
    [404, '/api/v1/tasks', 'warn'],
    [429, '/api/v1/auth/login', 'warn'],
    [500, '/api/v1/tasks', 'error'],
    [200, '/api/v1/health', 'debug'],
    [503, '/api/v1/health', 'error'],
  ])('answers %s on %s with %s', (statusCode, url, level) => {
    expect(
      toRequestLogLevel(requestOf({ url }), responseOf(statusCode), RULES),
    ).toBe(level)
  })
})

describe('toRequestMessage', () => {
  test('names the method, the hidden path and the status', () => {
    const request = requestOf({
      method: 'GET',
      originalUrl: `/api/v1/invites/${TOKEN}?x=1`,
    })

    expect(toRequestMessage(request, responseOf(404), RULES)).toBe(
      'GET /api/v1/invites/[redacted] 404',
    )
  })
})

describe('readRequestProps', () => {
  test('reads the user and the workspace', () => {
    const request = requestOf({
      user: { id: 'u1' },
      workspace: { workspace: { id: 'w1' } },
    })

    expect(readRequestProps(request)).toEqual({
      userId: 'u1',
      workspaceId: 'w1',
    })
  })

  test('is empty for a request without them', () => {
    expect(readRequestProps(requestOf({}))).toEqual({})
  })
})

describe('the parse of a request', () => {
  afterEach(() => vi.restoreAllMocks())

  test('runs once for the url of a request', () => {
    const parse = vi.spyOn(loggedRequestUrlSchema, 'safeParse')
    const request = requestOf({ url: '/api/v1/tasks', user: { id: 'u1' } })

    readRequestPath(request, RULES)
    readRequestPath(request, RULES)

    expect(parse).toHaveBeenCalledTimes(1)
  })
})
