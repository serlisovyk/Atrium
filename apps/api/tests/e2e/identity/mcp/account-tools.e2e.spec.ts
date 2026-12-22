import { Logger, type INestApplication } from '@nestjs/common'
import { connectMcpClient } from '@nestjs/mcp/testing'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { accountResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { connectWithToken, createToken } from '@tests/support/http/mcp-client'
import { addUser } from '@tests/support/seed/users'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

afterEach(() => vi.restoreAllMocks())

function textOf(result: { content?: unknown }): string {
  const [item] = Array.isArray(result.content) ? result.content : []

  return typeof item?.text === 'string' ? item.text : ''
}

describe('MCP tools of the account', () => {
  test('lists both tools for a token of any scopes', async () => {
    const user = addUser('Ada')

    const client = await connectWithToken(app, api, user.id, ['tasks:read'])

    const { tools } = await client.listTools()

    expect(tools.map(({ name }) => name).sort()).toEqual([
      'get-my-account',
      'update-my-settings',
    ])

    await client.close()
  })

  test('get-my-account answers the account of the token owner', async () => {
    const user = addUser('Ada')

    addUser('Grace')

    const client = await connectWithToken(app, api, user.id, ['account:read'])

    const result = await client.callTool({ name: 'get-my-account', arguments: {} })

    const { user: account } = accountResponseSchema.parse(JSON.parse(textOf(result)))

    expect(account.email).toBe(user.email)
    expect(result.isError).toBeUndefined()

    await client.close()
  })

  test('update-my-settings changes the theme and the language like PATCH /account', async () => {
    const user = addUser('Ada', { theme: 'light', language: 'uk' })

    const client = await connectWithToken(app, api, user.id, [
      'account:read',
      'account:write',
    ])

    const result = await client.callTool({
      name: 'update-my-settings',
      arguments: { theme: 'dark', language: 'en' },
    })

    const { user: account } = accountResponseSchema.parse(JSON.parse(textOf(result)))

    expect(account.theme).toBe('dark')
    expect(account.language).toBe('en')

    const rest = await api.as(user.id).get(API_ROUTES.account.root)

    expect(rest.body.user.theme).toBe('dark')

    await client.close()
  })

  test.each([
    ['no field', {}],
    ['an unknown theme', { theme: 'neon' }],
  ])(
    'update-my-settings with %s is a tool error and saves nothing',
    async (_label, input) => {
      const user = addUser('Ada', { theme: 'light' })

      const client = await connectWithToken(app, api, user.id, ['account:write'])

      const result = await client.callTool({
        name: 'update-my-settings',
        arguments: input,
      })

      expect(result.isError).toBe(true)

      const rest = await api.as(user.id).get(API_ROUTES.account.root)

      expect(rest.body.user.theme).toBe('light')

      await client.close()
    },
  )

  test('update-my-settings without account:write is refused and saves nothing', async () => {
    const user = addUser('Ada', { theme: 'light' })

    const client = await connectWithToken(app, api, user.id, ['account:read'])

    await expect(
      client.callTool({ name: 'update-my-settings', arguments: { theme: 'dark' } }),
    ).rejects.toBeInstanceOf(InsufficientScopeError)

    const rest = await api.as(user.id).get(API_ROUTES.account.root)

    expect(rest.body.user.theme).toBe('light')

    await client.close()
  })

  test('get-my-account without account:read is refused', async () => {
    const user = addUser('Ada')

    const client = await connectWithToken(app, api, user.id, ['account:write'])

    await expect(
      client.callTool({ name: 'get-my-account', arguments: {} }),
    ).rejects.toBeInstanceOf(InsufficientScopeError)

    await client.close()
  })

  test.each([
    ['its own message', null, 'Authentication is required'],
    ['no detail', new Error('connection lost'), 'Internal server error'],
  ])(
    'a failure of the service reaches the model with %s',
    async (_label, failure, message) => {
      const user = addUser('Ada')

      const client = await connectWithToken(app, api, user.id, ['account:read'])

      const logError = vi.spyOn(Logger.prototype, 'error')

      if (failure) {
        fakePrisma.user.findUnique.mockRejectedValueOnce(failure)
      } else {
        fakePrisma.user.findUnique.mockResolvedValueOnce(null)
      }

      const result = await client.callTool({ name: 'get-my-account', arguments: {} })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe(message)
      expect(logError.mock.calls).toEqual(failure ? [[failure]] : [])

      await client.close()
    },
  )

  test('a token revoked after connecting is refused on the next call', async () => {
    const user = addUser('Ada')

    const { token, accessToken } = await createToken(api, user.id, ['account:read'])

    const client = await connectMcpClient(app, { token })

    await api.as(user.id).delete(API_ROUTES.account.accessTokens(accessToken.id))

    await expect(
      client.callTool({ name: 'get-my-account', arguments: {} }),
    ).rejects.toMatchObject({ data: { status: 401 } })

    await client.close()
  })
})
