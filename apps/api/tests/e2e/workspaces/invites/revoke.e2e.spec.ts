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
import {
  db,
  fakePrisma,
  resetFakePrisma,
  type StoredInvite,
} from '@tests/support/fake-prisma'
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

describe('DELETE /api/v1/workspaces/:slug/invites/:id', () => {
  test.each([ADMIN, MEMBER, GUEST])(
    'lets the owner revoke an invite as %s',
    async (role) => {
      const { teamId, users: team } = seedTeam()
      const invite = storeInvite(teamId, { createdById: team[ADMIN].id, role })

      const response = await send(
        'delete',
        team[OWNER].id,
        `${INVITES_PATH}/${invite.id}`,
      )

      expect(response.status).toBe(204)
      expect(response.text).toBe('')
      expect(invite.revokedAt).toBeInstanceOf(Date)
    },
  )

  test.each([MEMBER, GUEST])(
    'lets an admin revoke an invite as %s',
    async (role) => {
      const { teamId, users: team } = seedTeam()
      const invite = storeInvite(teamId, { createdById: team[OWNER].id, role })

      const response = await send(
        'delete',
        team[ADMIN].id,
        `${INVITES_PATH}/${invite.id}`,
      )

      expect(response.status).toBe(204)
      expect(invite.revokedAt).toBeInstanceOf(Date)
    },
  )

  test('answers 403 FORBIDDEN to an admin who revokes an invite as admin', async () => {
    const { teamId, users: team } = seedTeam()
    const invite = storeInvite(teamId, { createdById: team[OWNER].id, role: ADMIN })

    const response = await send(
      'delete',
      team[ADMIN].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(invite.revokedAt).toBeNull()
  })

  test('removes the invite from the list', async () => {
    const { teamId, users: team } = seedTeam()
    const kept = storeInvite(teamId, { createdById: team[OWNER].id })
    const revoked = storeInvite(teamId, { createdById: team[OWNER].id })

    await send('delete', team[OWNER].id, `${INVITES_PATH}/${revoked.id}`)
    const response = await send('get', team[OWNER].id, INVITES_PATH)

    const ids = invitesResponseSchema
      .parse(response.body)
      .invites.map(({ id }) => id)

    expect(ids).toEqual([kept.id])
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { teamId, users: team } = seedTeam()
    const invite = storeInvite(teamId, { createdById: team[OWNER].id })

    const response = await send(
      'delete',
      team[actor].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(403)
    expect(invite.revokedAt).toBeNull()
  })

  test('answers 400 to an id that is not a uuid', async () => {
    const { users: team } = seedTeam()

    const response = await send('delete', team[OWNER].id, `${INVITES_PATH}/nope`)

    expect(response.status).toBe(400)
  })

  test('answers 404 for an id that does not exist', async () => {
    const { users: team } = seedTeam()

    const response = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${randomUUID()}`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for an invite of another workspace, and keeps it', async () => {
    const { teamId, users: team } = seedTeam()
    const foreign = addWorkspace('other')
    const invite = storeInvite(teamId, {
      createdById: team[OWNER].id,
      workspaceId: foreign.id,
    })

    const response = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(404)
    expect(invite.revokedAt).toBeNull()
  })

  test.each([
    ['revoked', { revokedAt: new Date() }],
    ['expired', { expiresAt: new Date(Date.now() - 1) }],
    ['used up', { maxUses: 1, usedCount: 1 }],
  ])('answers 404 for an invite that is already %s', async (_label, change) => {
    const { teamId, users: team } = seedTeam()
    const invite = storeInvite(teamId, { createdById: team[OWNER].id, ...change })

    const response = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 when another request revokes the invite between the check and the write', async () => {
    const { teamId, users: team } = seedTeam()
    const invite = storeInvite(teamId, { createdById: team[OWNER].id })
    fakePrisma.invite.updateMany.mockImplementationOnce(() => {
      invite.revokedAt = new Date()

      return Promise.resolve({ count: 0 })
    })

    const response = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe('NOT_FOUND')
  })

  test('answers 404 to a stranger of the workspace and revokes nothing', async () => {
    const { teamId, users: team } = seedTeam()
    const invite = storeInvite(teamId, { createdById: team[OWNER].id })
    const stranger = addUser('Stranger')

    const response = await send(
      'delete',
      stranger.id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(404)
    expect(invite.revokedAt).toBeNull()
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).delete(`${INVITES_PATH}/${randomUUID()}`)

    expect(response.status).toBe(401)
  })
})
