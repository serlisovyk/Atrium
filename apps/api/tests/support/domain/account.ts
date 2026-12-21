import { authResponseSchema } from '@atrium/shared'
import { db } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { logInUser, REGISTRATION, registerUser } from '@tests/support/http/auth'

export function registerAccount(api: ApiClient, email = REGISTRATION.email) {
  return registerUser(api, { ...REGISTRATION, email })
}

export function userOf(id: string) {
  return db.users.find((user) => user.id === id)
}

export function removeUser(id: string) {
  db.users.splice(
    db.users.findIndex((user) => user.id === id),
    1,
  )
}

export async function startSession(api: ApiClient, open = () => logInUser(api)) {
  const knownSessionIds = new Set(db.refreshTokens.map((row) => row.sessionId))

  const response = await open()

  const { accessToken, user } = authResponseSchema.parse(response.body)

  const sessionId = db.refreshTokens.find(
    (row) => !knownSessionIds.has(row.sessionId),
  )?.sessionId

  return { accessToken, user, sessionId }
}
