import { describe, expect, test } from 'vitest'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ACCESS_TOKEN_FIXTURE, SECRET_TOKEN } from '../testing'
import { accessTokensService } from './access-tokens.service'

const REQUEST = {
  name: 'Claude Desktop',
  scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
  expiresAt: null,
}

async function readRequest(fetchMock: ReturnType<typeof stubFetchHandler>) {
  const [request] = fetchMock.mock.calls[0] ?? []

  const url = new URL(request?.url ?? '')

  const text = (await request?.text()) ?? ''

  const body: unknown = text === '' ? undefined : JSON.parse(text)

  return {
    method: request?.method,
    pathname: url.pathname,
    search: url.search,
    body,
  }
}

describe('accessTokensService', () => {
  test('list gets a page of the tokens', async () => {
    const answer = {
      accessTokens: [ACCESS_TOKEN_FIXTURE],
      total: 1,
      page: 1,
      pageSize: 50,
    }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(
      accessTokensService.list({ page: 1, pageSize: 50 }),
    ).resolves.toEqual(answer)

    expect(await readRequest(fetchMock)).toMatchObject({
      method: 'GET',
      pathname: '/api/v1/account/access-tokens',
      search: '?page=1&pageSize=50',
    })
  })

  test('list rejects a payload that is not a list of tokens', async () => {
    stubFetchHandler(() => Response.json({ accessTokens: [{ id: 1 }] }))

    await expect(
      accessTokensService.list({ page: 1, pageSize: 50 }),
    ).rejects.toThrow()
  })

  test('create posts the request and returns the secret with the token', async () => {
    const answer = { token: SECRET_TOKEN, accessToken: ACCESS_TOKEN_FIXTURE }
    const fetchMock = stubFetchHandler(() => Response.json(answer, { status: 201 }))

    await expect(accessTokensService.create(REQUEST)).resolves.toEqual(answer)

    expect(await readRequest(fetchMock)).toMatchObject({
      method: 'POST',
      pathname: '/api/v1/account/access-tokens',
      body: REQUEST,
    })
  })

  test('create rejects an answer without the secret', async () => {
    stubFetchHandler(() =>
      Response.json({ accessToken: ACCESS_TOKEN_FIXTURE }, { status: 201 }),
    )

    await expect(accessTokensService.create(REQUEST)).rejects.toThrow()
  })

  test('create passes a failed request on', async () => {
    stubFetchHandler(() => errorResponse(400, 'VALIDATION'))

    await expect(accessTokensService.create(REQUEST)).rejects.toThrow()
  })

  test('revoke deletes the token by its id', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await accessTokensService.revoke(ACCESS_TOKEN_FIXTURE.id)

    expect(await readRequest(fetchMock)).toMatchObject({
      method: 'DELETE',
      pathname: `/api/v1/account/access-tokens/${ACCESS_TOKEN_FIXTURE.id}`,
    })
  })
})
