import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  createInviteResponseSchema,
  errorResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addUser } from '@tests/support/seed/users'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const INVITES_PATH = `/api/v1/workspaces/${TEAM_SLUG}/invites`

const CLOCK_TOLERANCE_MS = 5000

let app: INestApplication
let jwtService: JwtService
let server: App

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

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/invites', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets the owner invite as %s', async (role) => {
    const { users: team } = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, { role })

    const { invite, token } = createInviteResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(invite).toMatchObject({
      role,
      usedCount: 0,
      createdBy: { id: team[OWNER].id, name: 'Owen' },
    })
    expect(token.length).toBeGreaterThan(0)
    expect(db.invites).toHaveLength(1)
  })

  test.each([MEMBER, GUEST])('lets an admin invite as %s', async (role) => {
    const { users: team } = seedTeam()

    const response = await send('post', team[ADMIN].id, INVITES_PATH, { role })

    expect(response.status).toBe(201)
    expect(db.invites[0]).toMatchObject({ role, createdById: team[ADMIN].id })
  })

  test('answers 403 FORBIDDEN to an admin who invites as admin, and stores nothing', async () => {
    const { users: team } = seedTeam()

    const response = await send('post', team[ADMIN].id, INVITES_PATH, {
      role: ADMIN,
    })

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.invites).toHaveLength(0)
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const { users: team } = seedTeam()

    const response = await send('post', team[actor].id, INVITES_PATH, {
      role: GUEST,
    })

    expect(response.status).toBe(403)
    expect(db.invites).toHaveLength(0)
  })

  test.each([OWNER, ADMIN])(
    'answers 400 to the role owner from the %s',
    async (actor) => {
      const { users: team } = seedTeam()

      const response = await send('post', team[actor].id, INVITES_PATH, {
        role: OWNER,
      })

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(400)
      expect(error.code).toBe('VALIDATION_FAILED')
      expect(error.details).toEqual({ role: 'INVALID' })
      expect(db.invites).toHaveLength(0)
    },
  )

  test('expires in seven days and allows one use by default', async () => {
    const { users: team } = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: MEMBER,
    })

    const { invite } = createInviteResponseSchema.parse(response.body)
    const lifetime = Date.parse(invite.expiresAt) - Date.parse(invite.createdAt)

    expect(invite.maxUses).toBe(1)
    expect(Math.abs(lifetime - 7 * MS_PER_DAY)).toBeLessThan(CLOCK_TOLERANCE_MS)
  })

  test.each([1, 7, 30])('expires in %i days when asked', async (days) => {
    const { users: team } = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: MEMBER,
      expiresInDays: days,
    })

    const { invite } = createInviteResponseSchema.parse(response.body)
    const lifetime = Date.parse(invite.expiresAt) - Date.now()

    expect(response.status).toBe(201)
    expect(Math.abs(lifetime - days * MS_PER_DAY)).toBeLessThan(CLOCK_TOLERANCE_MS)
  })

  test('allows unlimited uses', async () => {
    const { users: team } = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: GUEST,
      maxUses: null,
    })

    expect(response.status).toBe(201)
    expect(response.body.invite.maxUses).toBeNull()
    expect(db.invites[0]?.maxUses).toBeNull()
  })

  test('keeps only the hash of the token', async () => {
    const { users: team } = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: MEMBER,
    })

    const { token } = createInviteResponseSchema.parse(response.body)

    expect(db.invites[0]?.tokenHash).toBe(hashToken(token))
    expect(JSON.stringify(db.invites)).not.toContain(token)
    expect(JSON.stringify(response.body.invite)).not.toContain(token)
    expect(Object.keys(response.body.invite)).not.toContain('tokenHash')
  })

  test('answers another token every time', async () => {
    const { users: team } = seedTeam()

    const first = await send('post', team[OWNER].id, INVITES_PATH, { role: MEMBER })
    const second = await send('post', team[OWNER].id, INVITES_PATH, {
      role: MEMBER,
    })

    expect(first.body.token).not.toBe(second.body.token)
  })

  test.each([
    ['an empty body', {}, 'role'],
    ['an unknown role', { role: 'boss' }, 'role'],
    ['two days', { role: 'member', expiresInDays: 2 }, 'expiresInDays'],
    ['five uses', { role: 'member', maxUses: 5 }, 'maxUses'],
    ['zero uses', { role: 'member', maxUses: 0 }, 'maxUses'],
  ])('answers 400 to %s', async (_label, body, field) => {
    const { users: team } = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, body)

    expect(response.status).toBe(400)
    expect(Object.keys(response.body.error.details)).toEqual([field])
    expect(db.invites).toHaveLength(0)
  })

  test('answers 404 to a stranger of the workspace, never 403', async () => {
    seedTeam()
    const stranger = addUser('Stranger')

    const response = await send('post', stranger.id, INVITES_PATH, { role: GUEST })

    expect(response.status).toBe(404)
    expect(db.invites).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).post(INVITES_PATH).send({ role: 'guest' })

    expect(response.status).toBe(401)
  })
})
