import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import {
  INVITE_TOKEN_MAX_LENGTH,
  invitePreviewResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import {
  INVALID_LINKS,
  seedWorkspace,
  storeInvite,
  TOKEN,
} from '@tests/support/domain/invite-link'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const PREVIEW_LIMIT = 30

let app: INestApplication
let jwtService: JwtService
let api: ApiClient
let teamId: string

beforeAll(async () => {
  ;({ app, api, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  teamId = seedWorkspace()
})

afterEach(() => vi.restoreAllMocks())

describe('GET /api/v1/invites/:token', () => {
  test('shows the workspace name and the role without a token', async () => {
    storeInvite(teamId, { role: GUEST })

    const response = await api.anonymous.get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(200)
    expect(invitePreviewResponseSchema.parse(response.body)).toEqual({
      workspaceName: 'Team of Ada',
      role: GUEST,
    })
    expect(response.text).not.toContain(teamId)
    expect(response.text).not.toContain('"team"')
  })

  test('shows a link that is used but not up yet', async () => {
    storeInvite(teamId, { maxUses: 2, usedCount: 1 })

    expect((await api.anonymous.get(API_ROUTES.invites.link(TOKEN))).status).toBe(
      200,
    )
  })

  test('shows an unlimited link however often it was used', async () => {
    storeInvite(teamId, { maxUses: null, usedCount: 500 })

    expect((await api.anonymous.get(API_ROUTES.invites.link(TOKEN))).status).toBe(
      200,
    )
  })

  test.each(INVALID_LINKS)('answers 404 NOT_FOUND to %s', async (_label, store) => {
    store(teamId)

    const response = await api.anonymous.get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(response.text).not.toContain('Team of Ada')
  })

  test('gives the same answer for every kind of invalid link', async () => {
    const answers = new Set<string>()

    for (const [, store] of INVALID_LINKS) {
      db.invites.length = 0
      store(teamId)

      const response = await api.anonymous.get(API_ROUTES.invites.link(TOKEN))

      answers.add(`${response.status} ${response.text}`)
    }

    expect(answers.size).toBe(1)
  })

  test('answers 400 to a token that is too long', async () => {
    const response = await api.anonymous.get(
      API_ROUTES.invites.link('a'.repeat(INVITE_TOKEN_MAX_LENGTH + 1)),
    )

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('answers 429 over the limit of one address', async () => {
    storeInvite(teamId)

    for (let call = 0; call < PREVIEW_LIMIT; call += 1) {
      await api.anonymous.get(API_ROUTES.invites.link(TOKEN))
    }

    const response = await api.anonymous.get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(429)
    expect(response.headers['retry-after']).toBeDefined()
  })
})

describe('GET /api/v1/invites/:token as a signed-in person', () => {
  test('adds the slug for a member of the workspace of a live link', async () => {
    storeInvite(teamId, { role: GUEST })
    const userId = randomUUID()

    join(userId, teamId, OWNER)

    const response = await api.as(userId).get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(200)
    expect(invitePreviewResponseSchema.parse(response.body)).toEqual({
      workspaceName: 'Team of Ada',
      role: GUEST,
      workspaceSlug: TEAM_SLUG,
    })
  })

  test.each(INVALID_LINKS.slice(1))(
    'adds the slug for a member of the workspace of %s',
    async (_label, store) => {
      store(teamId)
      const userId = randomUUID()

      join(userId, teamId, MEMBER)

      const response = await api.as(userId).get(API_ROUTES.invites.link(TOKEN))

      expect(response.status).toBe(200)
      expect(response.body).toMatchObject({ workspaceSlug: TEAM_SLUG })
    },
  )

  test('answers 404 to a member for an unknown token', async () => {
    const userId = randomUUID()

    join(userId, teamId, MEMBER)

    expect((await api.as(userId).get(API_ROUTES.invites.link(TOKEN))).status).toBe(
      404,
    )
  })

  test('gives no slug to a person who is not a member of a live link', async () => {
    storeInvite(teamId)

    const response = await api.as(randomUUID()).get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceName: 'Team of Ada', role: MEMBER })
    expect(response.text).not.toContain('team"')
  })

  test('gives no slug to a member of another workspace', async () => {
    storeInvite(teamId)
    const userId = randomUUID()
    const otherId = addWorkspace('other', 'Other team').id

    join(userId, otherId, OWNER)

    const response = await api.as(userId).get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceName: 'Team of Ada', role: MEMBER })
  })

  test.each(INVALID_LINKS)(
    'answers 404 to a person who is not a member of %s',
    async (_label, store) => {
      store(teamId)
      join(randomUUID(), teamId, OWNER)

      const response = await api.as(randomUUID()).get(API_ROUTES.invites.link(TOKEN))

      expect(response.status).toBe(404)
      expect(response.text).not.toContain('team"')
    },
  )

  test.each([
    ['a token that is not a JWT', () => 'Bearer not-a-jwt'],
    ['another scheme', () => 'Basic abc'],
    [
      'an expired token',
      () =>
        jwtService
          .signAsync({ sub: randomUUID(), sid: randomUUID() }, { expiresIn: -10 })
          .then((token) => `Bearer ${token}`),
    ],
  ])('treats %s as a guest on a live link', async (_label, authorize) => {
    storeInvite(teamId)
    join(randomUUID(), teamId, OWNER)

    const response = await api
      .withAuthorization(await authorize())
      .get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceName: 'Team of Ada', role: MEMBER })
  })

  test('treats a broken token as a guest on a dead link: 404, never 401', async () => {
    storeInvite(teamId, { revokedAt: new Date() })

    const response = await api
      .withAuthorization('Bearer not-a-jwt')
      .get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(404)
  })

  test('treats a token of a member that expired as a guest', async () => {
    storeInvite(teamId, { revokedAt: new Date() })
    const userId = randomUUID()

    join(userId, teamId, MEMBER)

    const token = await jwtService.signAsync(
      { sub: userId, sid: randomUUID() },
      { expiresIn: -10 },
    )

    expect(
      (
        await api
          .withAuthorization(`Bearer ${token}`)
          .get(API_ROUTES.invites.link(TOKEN))
      ).status,
    ).toBe(404)
  })
})
