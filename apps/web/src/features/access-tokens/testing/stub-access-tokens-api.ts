import { createAccessTokenRequestSchema, type AccessToken } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SECRET_TOKEN } from './access-token.fixture'

const TOKENS_PATH = '/api/v1/account/access-tokens'

const TOKEN_PATH_PATTERN = /^\/api\/v1\/account\/access-tokens\/([^/]+)$/

const CREATED_ID = '0195d6c0-0000-7000-8000-0000000000ff'

const CREATED_AT = '2026-12-21T10:00:00.000Z'

export function createAccessTokensApi(initial: readonly AccessToken[] = []) {
  let tokens = [...initial]

  let isListFailing = false

  let isRevokeFailing = false

  let isCreateFailing = false

  const requests: string[] = []

  const created: unknown[] = []

  const readList = (query: URLSearchParams) => {
    if (isListFailing) return errorResponse(500, 'INTERNAL')

    const page = Number(query.get('page') ?? 1)

    const pageSize = Number(query.get('pageSize') ?? 50)

    return Response.json({
      accessTokens: tokens.slice((page - 1) * pageSize, page * pageSize),
      total: tokens.length,
      page,
      pageSize,
    })
  }

  const create = async (request: Request) => {
    if (isCreateFailing) return errorResponse(500, 'INTERNAL')

    const body: unknown = await request.json()

    created.push(body)

    const { name, scopes, expiresAt } = createAccessTokenRequestSchema.parse(body)

    const accessToken: AccessToken = {
      id: CREATED_ID,
      name,
      prefix: SECRET_TOKEN.slice(0, 8),
      scopes,
      expiresAt,
      lastUsedAt: null,
      revokedAt: null,
      createdAt: CREATED_AT,
    }

    tokens = [accessToken, ...tokens]

    return Response.json({ token: SECRET_TOKEN, accessToken }, { status: 201 })
  }

  const revoke = (id: string) => {
    if (isRevokeFailing) return errorResponse(500, 'INTERNAL')

    tokens = tokens.map((token) => {
      return token.id === id ? { ...token, revokedAt: CREATED_AT } : token
    })

    return new Response(null, { status: 204 })
  }

  const answer = (request: Request) => {
    const { pathname, searchParams } = new URL(request.url)

    requests.push(`${request.method} ${pathname}`)

    if (pathname === TOKENS_PATH && request.method === 'GET') {
      return readList(searchParams)
    }

    if (pathname === TOKENS_PATH && request.method === 'POST') {
      return create(request)
    }

    const match = TOKEN_PATH_PATTERN.exec(pathname)

    if (match && request.method === 'DELETE') return revoke(match[1] ?? '')
  }

  const failList = (isFailing: boolean) => {
    isListFailing = isFailing
  }

  const failRevoke = (isFailing: boolean) => {
    isRevokeFailing = isFailing
  }

  const failCreate = (isFailing: boolean) => {
    isCreateFailing = isFailing
  }

  return { answer, failList, failRevoke, failCreate, requests, created }
}

export function stubAccessTokensApi(initial: readonly AccessToken[] = []) {
  const api = createAccessTokensApi(initial)

  const fetchMock = stubFetchHandler((request) => {
    return api.answer(request) ?? errorResponse(404, 'NOT_FOUND')
  })

  return { fetchMock, ...api }
}
