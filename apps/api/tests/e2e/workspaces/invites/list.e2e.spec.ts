import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { invitesResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma, type StoredInvite } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const INVITES_PATH = `/api/v1/workspaces/${TEAM_SLUG}/invites`

let app: INestApplication
let jwtService: JwtService
let server: App
let invitesStored = 0

interface InviteChange extends Partial<StoredInvite> {
  createdById: string
}

function storeInvite(workspaceId: string, change: InviteChange) {
  invitesStored += 1

  const invite: StoredInvite = {
    id: randomUUID(),
    workspaceId,
    tokenHash: hashToken(randomUUID()),
    role: MEMBER,
    expiresAt: new Date(Date.now() + MS_PER_DAY),
    maxUses: 1,
    usedCount: 0,
    revokedAt: null,
    createdAt: new Date(Date.now() - 100_000 + invitesStored * 1000),
    ...change,
  }

  db.invites.push(invite)

  return invite
}

function send(
  method: 'get' | 'post' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  invitesStored = 0
})

describe('GET /api/v1/workspaces/:slug/invites', () => {
  test.each([OWNER, ADMIN])('lists the active invites for the %s', async (actor) => {
    const { teamId, users: team } = seedTeam()
    storeInvite(teamId, { createdById: team[OWNER].id, role: ADMIN })
    storeInvite(teamId, {
      createdById: team[ADMIN].id,
      role: GUEST,
      maxUses: null,
      usedCount: 4,
    })

    const response = await send('get', team[actor].id, INVITES_PATH)

    const { invites: listed } = invitesResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(listed.map(({ role }) => role)).toEqual([GUEST, ADMIN])
    expect(listed[0]).toMatchObject({
      maxUses: null,
      usedCount: 4,
      createdBy: { id: team[ADMIN].id, name: 'Alice' },
    })
  })

  test('answers an empty list when there is none', async () => {
    const { users: team } = seedTeam()

    const response = await send('get', team[OWNER].id, INVITES_PATH)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ invites: [], total: 0, page: 1, pageSize: 50 })
  })

  test('leaves out revoked, expired and used-up invites', async () => {
    const { teamId, users: team } = seedTeam()
    const active = storeInvite(teamId, { createdById: team[OWNER].id })
    storeInvite(teamId, { createdById: team[OWNER].id, revokedAt: new Date() })
    storeInvite(teamId, {
      createdById: team[OWNER].id,
      expiresAt: new Date(Date.now() - 1),
    })
    storeInvite(teamId, { createdById: team[OWNER].id, maxUses: 1, usedCount: 1 })
    const unlimited = storeInvite(teamId, {
      createdById: team[OWNER].id,
      maxUses: null,
      usedCount: 50,
    })

    const response = await send('get', team[OWNER].id, INVITES_PATH)

    const ids = invitesResponseSchema
      .parse(response.body)
      .invites.map(({ id }) => id)

    expect(ids.toSorted()).toEqual([active.id, unlimited.id].toSorted())
  })

  test('never lists the invites of another workspace', async () => {
    const { teamId, users: team } = seedTeam()
    const foreign = addWorkspace('other')
    storeInvite(teamId, { createdById: team[OWNER].id, workspaceId: foreign.id })

    const response = await send('get', team[OWNER].id, INVITES_PATH)

    expect(invitesResponseSchema.parse(response.body)).toMatchObject({
      invites: [],
      total: 0,
    })
  })

  test('cuts the list into pages, the newest first, and counts them all', async () => {
    const { teamId, users: team } = seedTeam()
    const invites = Array.from({ length: 5 }, () =>
      storeInvite(teamId, { createdById: team[OWNER].id }),
    )

    const response = await send(
      'get',
      team[OWNER].id,
      `${INVITES_PATH}?page=2&pageSize=2`,
    )

    const page = invitesResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(page.invites.map(({ id }) => id)).toEqual([
      invites[2]?.id,
      invites[1]?.id,
    ])
    expect(page).toMatchObject({ total: 5, page: 2, pageSize: 2 })
  })

  test('answers an empty page past the end with the real total', async () => {
    const { teamId, users: team } = seedTeam()
    storeInvite(teamId, { createdById: team[OWNER].id })

    const response = await send('get', team[OWNER].id, `${INVITES_PATH}?page=9`)

    expect(invitesResponseSchema.parse(response.body)).toMatchObject({
      invites: [],
      total: 1,
      page: 9,
    })
  })

  test.each([['?page=0'], ['?page=x'], ['?pageSize=0'], ['?pageSize=101']])(
    'answers 400 to %s',
    async (query) => {
      const { users: team } = seedTeam()

      const response = await send('get', team[OWNER].id, INVITES_PATH + query)

      expect(response.status).toBe(400)
      expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
    },
  )

  test('answers no token and no hash', async () => {
    const { teamId, users: team } = seedTeam()
    const stored = storeInvite(teamId, { createdById: team[OWNER].id })

    const response = await send('get', team[OWNER].id, INVITES_PATH)

    expect(Object.keys(response.body.invites[0]).sort()).toEqual([
      'createdAt',
      'createdBy',
      'expiresAt',
      'id',
      'maxUses',
      'role',
      'usedCount',
    ])
    expect(response.text).not.toContain(stored.tokenHash)
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { teamId, users: team } = seedTeam()
    storeInvite(teamId, { createdById: team[OWNER].id })

    const response = await send('get', team[actor].id, INVITES_PATH)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
  })

  test('answers 404 to a stranger, as to a missing workspace', async () => {
    const { teamId, users: team } = seedTeam()
    storeInvite(teamId, { createdById: team[OWNER].id })
    const stranger = addUser('Stranger')

    const foreign = await send('get', stranger.id, INVITES_PATH)
    const missing = await send(
      'get',
      stranger.id,
      '/api/v1/workspaces/nothing/invites',
    )

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(INVITES_PATH)

    expect(response.status).toBe(401)
  })
})
