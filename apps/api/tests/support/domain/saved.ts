import type { App } from 'supertest/types'
import { savedResponseSchema, type SavedKind } from '@atrium/shared'
import { callAs } from '@tests/support/http/call-as'
import type { Session } from '@tests/support/integration/types'

export const SAVED_PATH = '/api/v1/saved'

export function savedTaskPath(taskId: string) {
  return `${SAVED_PATH}/tasks/${taskId}`
}

export function savedProjectPath(projectId: string) {
  return `${SAVED_PATH}/projects/${projectId}`
}

export async function listSavedAs(server: App, session: Session, kind?: SavedKind) {
  const query = kind ? `?kind=${kind}` : ''

  const response = await callAs(server, 'get', session, SAVED_PATH + query)

  return savedResponseSchema.parse(response.body).items
}
