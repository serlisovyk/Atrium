import request from 'supertest'
import type { App } from 'supertest/types'
import type { Session } from '@tests/support/integration/types'

export function callAs(
  server: App,
  method: 'get' | 'put' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
) {
  return request(server)[method](path).set('Authorization', `Bearer ${token}`)
}
