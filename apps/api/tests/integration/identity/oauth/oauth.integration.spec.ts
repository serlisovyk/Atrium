import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { OAUTH_PROVIDER } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  GITHUB_CONFIG,
  GOOGLE_CONFIG,
  signInWithGithub,
  signInWithGoogle,
} from '@tests/support/domain/oauth'
import { createFakeGithub, toGithubPerson } from '@tests/support/fakes/fake-github'
import { createFakeGoogle, toGooglePerson } from '@tests/support/fakes/fake-google'
import type { ApiClient } from '@tests/support/http/api-client'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@oauth-integration.test'

const WEB_URL = 'https://app.atrium.test'

const SIGNED_IN_URL = `${WEB_URL}/`

const github = createFakeGithub()

const google = createFakeGoogle()

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { uniqueEmail, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

function createPerson() {
  const email = uniqueEmail()

  github.person = toGithubPerson({
    id: Math.floor(Math.random() * 1_000_000_000) + 1,
    emails: [{ email, primary: true, verified: true }],
  })

  return email
}

function findUsers(email: string) {
  return prisma.db.user.findMany({
    where: { email },
    include: { oauthAccounts: true, refreshTokens: true },
  })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp({
    ...GITHUB_CONFIG,
    ...GOOGLE_CONFIG,
    'app.webUrl': WEB_URL,
  }))
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
  vi.unstubAllGlobals()
})

beforeEach(async () => {
  await resetRedisRateLimits()
  github.reset()
  google.reset()
  vi.stubGlobal('fetch', github.fetch)
})

describe('the sign-in through GitHub on PostgreSQL', () => {
  test('creates one account and finds it again', async () => {
    const email = createPerson()

    const first = await signInWithGithub(api)
    const second = await signInWithGithub(api)
    const users = await findUsers(email)

    expect(first.get('Location')).toBe(SIGNED_IN_URL)
    expect(second.get('Location')).toBe(SIGNED_IN_URL)
    expect(users).toHaveLength(1)
    expect(users[0]?.passwordHash).toBeNull()
    expect(users[0]?.oauthAccounts).toHaveLength(1)
    expect(users[0]?.refreshTokens).toHaveLength(2)
  })

  test('creates one account for two returns of a new person at once', async () => {
    const email = createPerson()

    const responses = await Promise.all([
      signInWithGithub(api),
      signInWithGithub(api),
    ])
    const users = await findUsers(email)

    expect(responses.map((response) => response.get('Location'))).toEqual([
      SIGNED_IN_URL,
      SIGNED_IN_URL,
    ])
    expect(users).toHaveLength(1)
    expect(users[0]?.oauthAccounts).toHaveLength(1)
    expect(users[0]?.refreshTokens).toHaveLength(2)
  })

  test('keeps one account of a provider per user and removes it with the user', async () => {
    const email = createPerson()
    await signInWithGithub(api)
    const [user] = await findUsers(email)
    const userId = user?.id ?? ''

    const second = prisma.db.oauthAccount.create({
      data: {
        userId,
        provider: OAUTH_PROVIDER.GITHUB,
        providerUserId: crypto.randomUUID(),
        email,
      },
    })

    await expect(second).rejects.toMatchObject({ code: 'P2002' })
    await prisma.db.user.delete({ where: { id: userId } })
    await expect(prisma.db.oauthAccount.count({ where: { userId } })).resolves.toBe(
      0,
    )
  })
})

describe('the sign-in through Google on PostgreSQL', () => {
  test('creates one account, finds it again and links nothing by email', async () => {
    const email = createPerson()
    await signInWithGithub(api)
    const googleEmail = uniqueEmail()
    google.person = toGooglePerson({ sub: crypto.randomUUID(), email: googleEmail })
    vi.stubGlobal('fetch', google.fetch)

    const first = await signInWithGoogle(api)
    const second = await signInWithGoogle(api)
    google.person = toGooglePerson({ sub: crypto.randomUUID(), email })
    const taken = await signInWithGoogle(api)
    const [user] = await findUsers(googleEmail)
    const [githubUser] = await findUsers(email)

    expect(first.get('Location')).toBe(SIGNED_IN_URL)
    expect(second.get('Location')).toBe(SIGNED_IN_URL)
    expect(taken.get('Location')).toBe(`${WEB_URL}/login?error=EMAIL_TAKEN`)
    expect(user?.oauthAccounts.map(({ provider }) => provider)).toEqual(['google'])
    expect(user?.refreshTokens).toHaveLength(2)
    expect(githubUser?.oauthAccounts).toHaveLength(1)
  })
})
