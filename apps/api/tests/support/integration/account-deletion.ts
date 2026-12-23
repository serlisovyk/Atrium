import { authResponseSchema, taskResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { readRefreshToken } from '@tests/support/http/auth'
import { resetRedisRateLimits } from './rate-limits'
import type { Session, Team } from './types'

export async function registerAccount(api: ApiClient, email: string) {
  await resetRedisRateLimits()

  const response = await api.anonymous.post(API_ROUTES.auth.register, {
    email,
    name: USER_NAME,
    password: PASSWORD,
  })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  const refreshToken = readRefreshToken(response)

  return { id: user.id, token: accessToken, refreshToken, email }
}

export async function deleteAccount(
  api: ApiClient,
  account: Session,
  currentPassword = PASSWORD,
) {
  await resetRedisRateLimits()

  return api.as(account).delete(API_ROUTES.account.root, { currentPassword })
}

export function addMembership(
  prisma: PrismaService,
  team: Team,
  userId: string,
  role: 'admin' | 'member' = 'member',
) {
  return prisma.db.membership.create({
    data: { userId, workspaceId: team.id, role },
  })
}

export async function readTask(
  api: ApiClient,
  team: Team,
  number: number,
  key: string,
) {
  const response = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project(key).tasks(number))

  return taskResponseSchema.parse(response.body).task
}
