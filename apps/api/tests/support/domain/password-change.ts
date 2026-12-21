import { NEW_PASSWORD } from '@tests/support/constants'
import { db } from '@tests/support/fake-prisma'
import { REGISTRATION } from '@tests/support/http/auth'

export const PASSWORD_LIMIT = 5

export const PASSWORD_WINDOW_MS = 15 * 60 * 1000

export function validChange() {
  return { currentPassword: REGISTRATION.password, newPassword: NEW_PASSWORD }
}

export function sessionIdsOf(userId: string) {
  return db.refreshTokens
    .filter((row) => row.userId === userId)
    .map((row) => row.sessionId)
}
