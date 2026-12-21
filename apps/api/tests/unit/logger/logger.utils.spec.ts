import { IncomingMessage, ServerResponse } from 'node:http'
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
import { createStub } from '@tests/support/fakes/create-stub'
import { API_ROUTES } from '@tests/support/http/api-routes'

const TOKEN = 'Zm9vYmFyLXRva2Vu'

const TASKS_ROUTE = API_ROUTES.workspace().project().tasks()

const RULES = createPathRules({
  secretSegments: ['invites', 'password-reset'],
  quietPaths: [API_ROUTES.health],
})

interface RequestFields extends Partial<IncomingMessage> {
  originalUrl?: string
  user?: { id: string }
  workspace?: { workspace: { id: string } }
}

function requestOf(fields: RequestFields) {
  return Object.assign(createStub(IncomingMessage), fields)
}

function responseOf(statusCode: number): ServerResponse {
  return createStub(ServerResponse, { statusCode })
}

describe('toLoggedPath', () => {
  test('drops the query string', () => {
    expect(
      toLoggedPath(`${API_ROUTES.workspaces}?searchTerm=secret&page=2`, RULES),
    ).toBe(API_ROUTES.workspaces)
  })

  test.each([
    [API_ROUTES.invites.link(TOKEN), API_ROUTES.invites.link('[redacted]')],
    [`${API_ROUTES.invites.link(TOKEN)}?x=1`, API_ROUTES.invites.link('[redacted]')],
    [API_ROUTES.invites.accept(TOKEN), API_ROUTES.invites.accept('[redacted]')],
    [API_ROUTES.passwordReset(TOKEN), API_ROUTES.passwordReset('[redacted]')],
  ])('hides the token of %s', (path, expected) => {
    expect(toLoggedPath(path, RULES)).toBe(expected)
  })

  test('keeps the path of a workspace invite list', () => {
    expect(toLoggedPath(API_ROUTES.workspace().invites(), RULES)).toBe(
      API_ROUTES.workspace().invites(),
    )
  })

  test('is empty for no url', () => {
    expect(toLoggedPath(undefined, RULES)).toBe('')
  })
})

describe('toRequestLogLevel', () => {
  test.each([
    [200, TASKS_ROUTE, 'info'],
    [302, TASKS_ROUTE, 'info'],
    [404, TASKS_ROUTE, 'warn'],
    [429, API_ROUTES.auth.login, 'warn'],
    [500, TASKS_ROUTE, 'error'],
    [200, API_ROUTES.health, 'debug'],
    [503, API_ROUTES.health, 'error'],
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
      originalUrl: `${API_ROUTES.invites.link(TOKEN)}?x=1`,
    })

    expect(toRequestMessage(request, responseOf(404), RULES)).toBe(
      `GET ${API_ROUTES.invites.link('[redacted]')} 404`,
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

describe('readRequestPath', () => {
  afterEach(() => vi.restoreAllMocks())

  test('runs once for the url of a request', () => {
    const parse = vi.spyOn(loggedRequestUrlSchema, 'safeParse')
    const request = requestOf({ url: TASKS_ROUTE, user: { id: 'u1' } })

    readRequestPath(request, RULES)
    readRequestPath(request, RULES)

    expect(parse).toHaveBeenCalledTimes(1)
  })
})
