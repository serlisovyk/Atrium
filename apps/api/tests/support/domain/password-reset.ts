import {
  PASSWORD_RESET_TOKEN_MAX_LENGTH,
  passwordResetLinkResponseSchema,
} from '@atrium/shared'
import type { PasswordResetLink } from '@common/prisma/generated/client'
import { hashToken } from '@shared/utils'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addUser } from '@tests/support/seed/users'

export const ADMIN_EMAIL = 'admin@example.com'

export const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

export const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

export const RESET_LIMIT = 10

export const EMAIL_FAILURE_LIMIT = 10

export const TOO_LONG_TOKEN = 'a'.repeat(PASSWORD_RESET_TOKEN_MAX_LENGTH + 1)

export const ONE_HOUR_MS = 60 * 60 * 1000

export function userOf(id: string) {
  return db.users.find((user) => user.id === id)
}

export async function makeToken(api: ApiClient) {
  const response = await api.as(ADMIN_ID).post(API_ROUTES.admin.resetLink(ADA_ID))

  return passwordResetLinkResponseSchema.parse(response.body).token
}

export function storeLink(token: string, changes: Partial<PasswordResetLink> = {}) {
  db.passwordResetLinks.push({
    id: crypto.randomUUID(),
    userId: ADA_ID,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + ONE_HOUR_MS),
    usedAt: null,
    createdAt: new Date(),
    ...changes,
  })
}

export async function createResetApp() {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID, passwordHash: 'admin-hash' })
  addUser('Ada', { id: ADA_ID, passwordHash: 'old-hash' })
  resetFakeRateLimits()

  return createTestApp({ adminEmails: [ADMIN_EMAIL] })
}
