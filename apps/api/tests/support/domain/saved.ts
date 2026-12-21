import { savedResponseSchema, type SavedKind } from '@atrium/shared'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Session } from '@tests/support/integration/types'

export async function listSavedAs(
  api: ApiClient,
  session: Session,
  kind?: SavedKind,
) {
  const query = kind ? `?kind=${kind}` : ''

  const response = await api.as(session).get(API_ROUTES.saved.root + query)

  return savedResponseSchema.parse(response.body).items
}
