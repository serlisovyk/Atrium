import { randomUUID } from 'node:crypto'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import type { Session } from '@tests/support/integration/types'

export const REFRESH_COOKIE_NAME = 'atrium_refresh'

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete' | 'options'

type Call = (path: string, body?: object) => request.Test

export interface ApiCaller {
  get: Call
  post: Call
  put: Call
  patch: Call
  delete: Call
  options: Call
}

function createCaller(server: App, headers: Record<string, string>): ApiCaller {
  function send(method: Method): Call {
    return (path, body) => {
      const pending = request(server)[method](path).set(headers)

      return body === undefined ? pending : pending.send(body)
    }
  }

  return {
    get: send('get'),
    post: send('post'),
    put: send('put'),
    patch: send('patch'),
    delete: send('delete'),
    options: send('options'),
  }
}

export function createApiClient(server: App, jwtService?: JwtService) {
  function accessTokenOf(subject: string | Session) {
    if (typeof subject !== 'string') return subject.token

    if (!jwtService) {
      throw new Error('This API client has no JwtService to sign a token')
    }

    return jwtService.sign({ sub: subject, sid: randomUUID() })
  }

  return {
    anonymous: createCaller(server, {}),
    as: (subject: string | Session) =>
      createCaller(server, { Authorization: `Bearer ${accessTokenOf(subject)}` }),
    withToken: (token: string) =>
      createCaller(server, { Authorization: `Bearer ${token}` }),
    withAuthorization: (header: string) =>
      createCaller(server, { Authorization: header }),
    withCookie: (cookie: string) => createCaller(server, { Cookie: cookie }),
    withRefreshCookie: (token: string) =>
      createCaller(server, { Cookie: `${REFRESH_COOKIE_NAME}=${token}` }),
  }
}

export type ApiClient = ReturnType<typeof createApiClient>
