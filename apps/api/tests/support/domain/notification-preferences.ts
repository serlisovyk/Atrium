import {
  notificationPreferencesResponseSchema,
  type NotificationType,
} from '@atrium/shared'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Session } from '@tests/support/integration/types'

export async function preferencesOf(api: ApiClient, session: Session) {
  const response = await api
    .as(session)
    .get(API_ROUTES.account.notificationPreferences)

  return notificationPreferencesResponseSchema.parse(response.body).items
}

export function putPreferences(api: ApiClient, session: Session, body: object) {
  return api.as(session).put(API_ROUTES.account.notificationPreferences, body)
}

export function turnOff(
  api: ApiClient,
  session: Session,
  ...types: NotificationType[]
) {
  return putPreferences(api, session, {
    items: types.map((type) => ({ type, enabled: false })),
  })
}
