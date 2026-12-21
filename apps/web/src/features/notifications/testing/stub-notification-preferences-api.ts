import {
  updateNotificationPreferencesRequestSchema,
  type NotificationPreference,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'

const PREFERENCES_PATH = '/api/v1/account/notification-preferences'

export function createNotificationPreferencesApi(
  initial: readonly NotificationPreference[],
) {
  let items = [...initial]

  let isReadFailing = false

  let isSaveFailing = false

  const saves: NotificationPreference[][] = []

  const read = () => {
    if (isReadFailing) return errorResponse(500, 'INTERNAL')

    return Response.json({ items })
  }

  const save = async (request: Request) => {
    const body = updateNotificationPreferencesRequestSchema.parse(
      await request.json(),
    )

    saves.push(body.items)

    if (isSaveFailing) return errorResponse(500, 'INTERNAL')

    items = body.items

    return Response.json({ items })
  }

  const answer = (request: Request) => {
    const { pathname } = new URL(request.url)

    if (pathname !== PREFERENCES_PATH) return undefined

    if (request.method === 'PUT') return save(request)

    return read()
  }

  const failRead = (isFailing: boolean) => {
    isReadFailing = isFailing
  }

  const failSave = (isFailing: boolean) => {
    isSaveFailing = isFailing
  }

  return { answer, failRead, failSave, saves }
}
