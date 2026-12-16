import request from 'supertest'
import type { App } from 'supertest/types'
import { savedResponseSchema, type SavedKind } from '@atrium/shared'
import type { Session } from './integration'

export const SAVED_PATH = '/api/v1/saved'

export function savedTaskPath(taskId: string) {
  return `${SAVED_PATH}/tasks/${taskId}`
}

export function savedProjectPath(projectId: string) {
  return `${SAVED_PATH}/projects/${projectId}`
}

export function callAs(
  server: App,
  method: 'get' | 'put' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
) {
  return request(server)[method](path).set('Authorization', `Bearer ${token}`)
}

export async function listSavedAs(server: App, session: Session, kind?: SavedKind) {
  const query = kind ? `?kind=${kind}` : ''

  const response = await callAs(server, 'get', session, SAVED_PATH + query)

  return savedResponseSchema.parse(response.body).items
}
