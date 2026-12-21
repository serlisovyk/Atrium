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
  acceptInviteResponseSchema,
  INVITE_TOKEN_MAX_LENGTH,
  invitePreviewResponseSchema,
  WORKSPACE_MEMBERS_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { Invite } from '@common/prisma/generated/client'
import { MS_PER_DAY, INVITE_BUS_EVENT } from '@shared/constants'
import { hashToken } from '@shared/utils'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const TOKEN = 'a-valid-token'

const PREVIEW_LIMIT = 30

const ACCEPT_LIMIT = 10

let app: INestApplication
let jwtService: JwtService
let api: ApiClient
let teamId: string
let bus: BusSpy

function seedWorkspace() {
  teamId = addWorkspace(TEAM_SLUG, 'Team of Ada').id
}

function storeInvite(change: Partial<Invite> = {}) {
  const invite: Invite = {
    id: randomUUID(),
    workspaceId: teamId,
    tokenHash: hashToken(TOKEN),
    role: MEMBER,
    expiresAt: new Date(Date.now() + MS_PER_DAY),
    maxUses: 1,
    usedCount: 0,
    createdById: randomUUID(),
    revokedAt: null,
    createdAt: new Date(),
    ...change,
  }

  db.invites.push(invite)

  return invite
}

const INVALID_LINKS: [string, () => void][] = [
  ['an unknown token', () => undefined],
  ['a revoked link', () => void storeInvite({ revokedAt: new Date() })],
  [
    'an expired link',
    () => void storeInvite({ expiresAt: new Date(Date.now() - 1000) }),
  ],
  ['a used-up link', () => void storeInvite({ maxUses: 1, usedCount: 1 })],
]

beforeAll(async () => {
  ;({ app, api, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  seedWorkspace()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('GET /api/v1/invites/:token', () => {
  test('shows the workspace name and the role without a token', async () => {
    storeInvite({ role: GUEST })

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
    storeInvite({ maxUses: 2, usedCount: 1 })

    expect((await api.anonymous.get(API_ROUTES.invites.link(TOKEN))).status).toBe(
      200,
    )
  })

  test('shows an unlimited link however often it was used', async () => {
    storeInvite({ maxUses: null, usedCount: 500 })

    expect((await api.anonymous.get(API_ROUTES.invites.link(TOKEN))).status).toBe(
      200,
    )
  })

  test.each(INVALID_LINKS)('answers 404 NOT_FOUND to %s', async (_label, store) => {
    store()

    const response = await api.anonymous.get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(response.text).not.toContain('Team of Ada')
  })

  test('gives the same answer for every kind of invalid link', async () => {
    const answers = new Set<string>()

    for (const [, store] of INVALID_LINKS) {
      db.invites.length = 0
      store()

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
    storeInvite()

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
    storeInvite({ role: GUEST })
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
      store()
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
    storeInvite()

    const response = await api.as(randomUUID()).get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceName: 'Team of Ada', role: MEMBER })
    expect(response.text).not.toContain('team"')
  })

  test('gives no slug to a member of another workspace', async () => {
    storeInvite()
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
      store()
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
    storeInvite()
    join(randomUUID(), teamId, OWNER)

    const response = await api
      .withAuthorization(await authorize())
      .get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceName: 'Team of Ada', role: MEMBER })
  })

  test('treats a broken token as a guest on a dead link: 404, never 401', async () => {
    storeInvite({ revokedAt: new Date() })

    const response = await api
      .withAuthorization('Bearer not-a-jwt')
      .get(API_ROUTES.invites.link(TOKEN))

    expect(response.status).toBe(404)
  })

  test('treats a token of a member that expired as a guest', async () => {
    storeInvite({ revokedAt: new Date() })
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

describe('POST /api/v1/invites/:token/accept', () => {
  test('answers 401 without an access token', async () => {
    const invite = storeInvite()

    const response = await api.anonymous.post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(401)
    expect(invite.usedCount).toBe(0)
    expect(db.memberships).toHaveLength(0)
  })

  test('adds the user with the role of the link and spends a use', async () => {
    const invite = storeInvite({ role: GUEST, maxUses: 3 })
    const userId = randomUUID()

    const response = await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(acceptInviteResponseSchema.parse(response.body)).toEqual({
      workspaceSlug: TEAM_SLUG,
    })
    expect(db.memberships).toMatchObject([
      { userId, workspaceId: teamId, role: GUEST },
    ])
    expect(invite.usedCount).toBe(1)
  })

  test('announces the join once, with the invite, the person and the role', async () => {
    const invite = storeInvite({ role: GUEST, maxUses: 3 })
    const userId = randomUUID()

    await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(bus.sent(INVITE_BUS_EVENT.ACCEPTED)).toEqual([
      { inviteId: invite.id, workspaceId: teamId, userId, role: GUEST },
    ])
  })

  test('announces nothing to a member who opens the link again, nor for a dead link', async () => {
    storeInvite()
    const userId = randomUUID()

    join(userId, teamId, MEMBER)

    await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))
    await api.as(randomUUID()).post(API_ROUTES.invites.accept('unknown-token'))

    expect(bus.sent(INVITE_BUS_EVENT.ACCEPTED)).toEqual([])
  })

  test('answers the slug to a member and changes neither the role nor the count', async () => {
    const invite = storeInvite({ role: GUEST })
    const userId = randomUUID()

    join(userId, teamId, OWNER)

    const response = await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceSlug: TEAM_SLUG })
    expect(db.memberships).toMatchObject([
      { userId, workspaceId: teamId, role: OWNER },
    ])
    expect(invite.usedCount).toBe(0)
  })

  test('answers the slug to a member who opens a link that is used up', async () => {
    const invite = storeInvite({ maxUses: 1, usedCount: 1 })
    const userId = randomUUID()

    join(userId, teamId, MEMBER)

    const response = await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(invite.usedCount).toBe(1)
  })

  test.each(INVALID_LINKS)('answers 404 NOT_FOUND to %s', async (_label, store) => {
    store()

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(db.memberships).toHaveLength(0)
  })

  test('gives the same answer as the preview for an invalid link', async () => {
    storeInvite({ revokedAt: new Date() })

    const shown = await api.anonymous.get(API_ROUTES.invites.link(TOKEN))
    const joined = await api.as(randomUUID()).post(API_ROUTES.invites.accept(TOKEN))

    expect(joined.status).toBe(shown.status)
    expect(joined.body).toEqual(shown.body)
  })

  test('answers 400 to a token that is too long', async () => {
    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept('a'.repeat(INVITE_TOKEN_MAX_LENGTH + 1)))

    expect(response.status).toBe(400)
  })

  test('answers 429 over the limit of one address', async () => {
    storeInvite({ maxUses: null })

    for (let call = 0; call < ACCEPT_LIMIT; call += 1) {
      await api.as(randomUUID()).post(API_ROUTES.invites.accept(TOKEN))
    }

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(429)
    expect(response.headers['retry-after']).toBeDefined()
  })
})

describe('POST /api/v1/invites/:token/accept over the member limit', () => {
  function fill(workspaceId: string, count: number) {
    Array.from({ length: count }, () => join(randomUUID(), workspaceId, MEMBER))
  }

  test('takes the last member under the limit', async () => {
    const invite = storeInvite()

    fill(teamId, WORKSPACE_MEMBERS_MAX - 1)

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(db.memberships).toHaveLength(WORKSPACE_MEMBERS_MAX)
    expect(invite.usedCount).toBe(1)
  })

  test('answers 409 WORKSPACE_MEMBERS_LIMIT at the limit and spends nothing', async () => {
    const invite = storeInvite()

    fill(teamId, WORKSPACE_MEMBERS_MAX)

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('WORKSPACE_MEMBERS_LIMIT')
    expect(db.memberships).toHaveLength(WORKSPACE_MEMBERS_MAX)
    expect(invite.usedCount).toBe(0)
    expect(db.auditEvents).toHaveLength(0)
  })

  test('does not refuse a member who opens the link again', async () => {
    const invite = storeInvite({ maxUses: null })
    const userId = randomUUID()

    fill(teamId, WORKSPACE_MEMBERS_MAX - 1)
    join(userId, teamId, MEMBER)

    const response = await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(db.memberships).toHaveLength(WORKSPACE_MEMBERS_MAX)
    expect(invite.usedCount).toBe(0)
  })

  test('does not count the members of another workspace', async () => {
    storeInvite()

    const otherId = addWorkspace('other').id

    fill(otherId, WORKSPACE_MEMBERS_MAX)

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
  })
})
