import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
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
  WORKSPACE_MEMBERS_MAX,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { INVITE_BUS_EVENT } from '@shared/constants'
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
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { toForeignKeyError } from '@tests/support/fakes/prisma-errors'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const ACCEPT_LIMIT = 10

let app: INestApplication
let api: ApiClient
let teamId: string

let bus: BusSpy

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
  teamId = seedWorkspace()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('POST /api/v1/invites/:token/accept', () => {
  test('answers 401 without an access token', async () => {
    const invite = storeInvite(teamId)

    const response = await api.anonymous.post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(401)
    expect(invite.usedCount).toBe(0)
    expect(db.memberships).toHaveLength(0)
  })

  test('adds the user with the role of the link and spends a use', async () => {
    const invite = storeInvite(teamId, { role: GUEST, maxUses: 3 })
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

  test('answers like a dead link when the workspace is deleted meanwhile', async () => {
    storeInvite(teamId)
    fakePrisma.membership.createMany.mockRejectedValueOnce(toForeignKeyError())

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(404)
    expect(bus.sent(INVITE_BUS_EVENT.ACCEPTED)).toEqual([])
  })

  test('announces the join once, with the invite, the person and the role', async () => {
    const invite = storeInvite(teamId, { role: GUEST, maxUses: 3 })
    const userId = randomUUID()

    await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(bus.sent(INVITE_BUS_EVENT.ACCEPTED)).toEqual([
      { inviteId: invite.id, workspaceId: teamId, userId, role: GUEST },
    ])
  })

  test('announces nothing to a member who opens the link again, nor for a dead link', async () => {
    storeInvite(teamId)
    const userId = randomUUID()

    join(userId, teamId, MEMBER)

    await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))
    await api.as(randomUUID()).post(API_ROUTES.invites.accept('unknown-token'))

    expect(bus.sent(INVITE_BUS_EVENT.ACCEPTED)).toEqual([])
  })

  test('answers the slug to a member and changes neither the role nor the count', async () => {
    const invite = storeInvite(teamId, { role: GUEST })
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
    const invite = storeInvite(teamId, { maxUses: 1, usedCount: 1 })
    const userId = randomUUID()

    join(userId, teamId, MEMBER)

    const response = await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(invite.usedCount).toBe(1)
  })

  test.each(INVALID_LINKS)('answers 404 NOT_FOUND to %s', async (_label, store) => {
    store(teamId)

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
    expect(db.memberships).toHaveLength(0)
  })

  test('gives the same answer as the preview for an invalid link', async () => {
    storeInvite(teamId, { revokedAt: new Date() })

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
    storeInvite(teamId, { maxUses: null })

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
    const invite = storeInvite(teamId)

    fill(teamId, WORKSPACE_MEMBERS_MAX - 1)

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(db.memberships).toHaveLength(WORKSPACE_MEMBERS_MAX)
    expect(invite.usedCount).toBe(1)
  })

  test('answers 409 WORKSPACE_MEMBERS_LIMIT at the limit and spends nothing', async () => {
    const invite = storeInvite(teamId)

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
    const invite = storeInvite(teamId, { maxUses: null })
    const userId = randomUUID()

    fill(teamId, WORKSPACE_MEMBERS_MAX - 1)
    join(userId, teamId, MEMBER)

    const response = await api.as(userId).post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
    expect(db.memberships).toHaveLength(WORKSPACE_MEMBERS_MAX)
    expect(invite.usedCount).toBe(0)
  })

  test('does not count the members of another workspace', async () => {
    storeInvite(teamId)

    const otherId = addWorkspace('other').id

    fill(otherId, WORKSPACE_MEMBERS_MAX)

    const response = await api
      .as(randomUUID())
      .post(API_ROUTES.invites.accept(TOKEN))

    expect(response.status).toBe(200)
  })
})
