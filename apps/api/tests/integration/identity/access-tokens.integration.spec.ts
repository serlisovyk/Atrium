import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { createAccessTokenResponseSchema } from '@atrium/shared'
import { AccessTokensService } from '@modules/identity/access-tokens'
import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY, MS_PER_MINUTE } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@access-tokens-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let service: AccessTokensService

const { registerUser, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createToken(user: Session) {
  const response = await api.as(user).post(API_ROUTES.account.accessTokens(), {
    name: 'Cursor',
    scopes: ['tasks:read', 'projects:read'],
    expiresAt: null,
  })

  return createAccessTokenResponseSchema.parse(response.body)
}

function rowOf(id: string) {
  return prisma.db.accessToken.findUniqueOrThrow({ where: { id } })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())

  service = app.get(AccessTokensService)
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('access tokens on PostgreSQL', () => {
  test('stores the hash and the prefix, never the secret', async () => {
    const user = await registerUser()

    const { token, accessToken } = await createToken(user)

    const row = await rowOf(accessToken.id)

    expect(row.tokenHash).toBe(hashToken(token))
    expect(row.prefix).toBe(token.slice(0, row.prefix.length))
    expect(JSON.stringify(row)).not.toContain(token)
    expect(row.scopes).toEqual(['tasks:read', 'projects:read'])
  })

  test('finds a live token and stops finding it once it is revoked', async () => {
    const user = await registerUser()

    const { token, accessToken } = await createToken(user)

    expect(await service.findActive(token)).toEqual({
      id: accessToken.id,
      userId: user.id,
      scopes: ['tasks:read', 'projects:read'],
    })

    await api.as(user).delete(API_ROUTES.account.accessTokens(accessToken.id))

    expect(await service.findActive(token)).toBeNull()
  })

  test('does not find an expired token', async () => {
    const user = await registerUser()

    const { token, accessToken } = await createToken(user)

    await prisma.db.accessToken.update({
      where: { id: accessToken.id },
      data: { expiresAt: new Date(Date.now() - MS_PER_DAY) },
    })

    expect(await service.findActive(token)).toBeNull()
  })

  test('does not find the token of a banned user', async () => {
    const user = await registerUser()

    const { token } = await createToken(user)

    await prisma.db.user.update({
      where: { id: user.id },
      data: { bannedAt: new Date() },
    })

    expect(await service.findActive(token)).toBeNull()
  })

  test('moves lastUsedAt at most once a minute', async () => {
    const user = await registerUser()

    const { token, accessToken } = await createToken(user)

    await service.findActive(token)

    const firstUse = (await rowOf(accessToken.id)).lastUsedAt

    expect(firstUse).toBeInstanceOf(Date)

    await service.findActive(token)

    expect((await rowOf(accessToken.id)).lastUsedAt).toEqual(firstUse)

    await prisma.db.accessToken.update({
      where: { id: accessToken.id },
      data: { lastUsedAt: new Date(Date.now() - MS_PER_MINUTE - 1) },
    })

    await service.findActive(token)

    const laterUse = (await rowOf(accessToken.id)).lastUsedAt

    expect(laterUse?.getTime()).toBeGreaterThan(firstUse?.getTime() ?? Infinity)
  })

  test('deletes the tokens with their user', async () => {
    const user = await registerUser()

    const { accessToken } = await createToken(user)

    await prisma.db.user.delete({ where: { id: user.id } })

    expect(
      await prisma.db.accessToken.findUnique({ where: { id: accessToken.id } }),
    ).toBeNull()
  })

  test('is refused on the REST routes', async () => {
    const user = await registerUser()

    const { token } = await createToken(user)

    const response = await api.withToken(token).get(API_ROUTES.account.root)

    expect(response.status).toBe(401)
  })
})
