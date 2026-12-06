import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  acceptInviteResponseSchema,
  errorResponseSchema,
  INVITE_TOKEN_MAX_LENGTH,
  invitePreviewResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { db, resetFakePrisma, type StoredInvite } from '../support/fake-prisma'
import { bearerOf } from '../support/requests'
import { addWorkspace, join } from '../support/seed'
import { createTestApp, throttlerStorage } from '../support/test-app'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const TOKEN = 'a-valid-token'

const PREVIEW_LIMIT = 30

const ACCEPT_LIMIT = 10

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function seedTeam() {
  teamId = addWorkspace('team', 'Team of Ada').id
}

function storeInvite(change: Partial<StoredInvite> = {}) {
  const invite: StoredInvite = {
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

function preview(token: string) {
  return request(server).get(`/api/v1/invites/${token}`)
}

async function accept(userId: string, token: string) {
  return request(server)
    .post(`/api/v1/invites/${token}/accept`)
    .set('Authorization', await bearerOf(jwtService, userId))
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
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  throttlerStorage.onApplicationShutdown()
  seedTeam()
})

describe('GET /api/v1/invites/:token', () => {
  test('shows the workspace name and the role without a token', async () => {
    storeInvite({ role: GUEST })

    const response = await preview(TOKEN)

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

    expect((await preview(TOKEN)).status).toBe(200)
  })

  test('shows an unlimited link however often it was used', async () => {
    storeInvite({ maxUses: null, usedCount: 500 })

    expect((await preview(TOKEN)).status).toBe(200)
  })

  test.each(INVALID_LINKS)('answers 404 NOT_FOUND to %s', async (_label, store) => {
    store()

    const response = await preview(TOKEN)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(response.text).not.toContain('Team of Ada')
  })

  test('gives the same answer for every kind of invalid link', async () => {
    const answers = new Set<string>()

    for (const [, store] of INVALID_LINKS) {
      db.invites.length = 0
      store()

      const response = await preview(TOKEN)

      answers.add(`${response.status} ${response.text}`)
    }

    expect(answers.size).toBe(1)
  })

  test('answers 400 to a token that is too long', async () => {
    const response = await preview('a'.repeat(INVITE_TOKEN_MAX_LENGTH + 1))

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
  })

  test('answers 429 over the limit of one address', async () => {
    storeInvite()

    for (let call = 0; call < PREVIEW_LIMIT; call += 1) await preview(TOKEN)

    const response = await preview(TOKEN)

    expect(response.status).toBe(429)
    expect(response.headers['retry-after']).toBeDefined()
  })
})

describe('POST /api/v1/invites/:token/accept', () => {
  test('answers 401 without an access token', async () => {
    const invite = storeInvite()

    const response = await request(server).post(`/api/v1/invites/${TOKEN}/accept`)

    expect(response.status).toBe(401)
    expect(invite.usedCount).toBe(0)
    expect(db.memberships).toHaveLength(0)
  })

  test('adds the user with the role of the link and spends a use', async () => {
    const invite = storeInvite({ role: GUEST, maxUses: 3 })
    const userId = randomUUID()

    const response = await accept(userId, TOKEN)

    expect(response.status).toBe(200)
    expect(acceptInviteResponseSchema.parse(response.body)).toEqual({
      workspaceSlug: 'team',
    })
    expect(db.memberships).toMatchObject([
      { userId, workspaceId: teamId, role: GUEST },
    ])
    expect(invite.usedCount).toBe(1)
  })

  test('answers the slug to a member and changes neither the role nor the count', async () => {
    const invite = storeInvite({ role: GUEST })
    const userId = randomUUID()

    join(userId, teamId, OWNER)

    const response = await accept(userId, TOKEN)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceSlug: 'team' })
    expect(db.memberships).toMatchObject([
      { userId, workspaceId: teamId, role: OWNER },
    ])
    expect(invite.usedCount).toBe(0)
  })

  test('answers the slug to a member who opens a link that is used up', async () => {
    const invite = storeInvite({ maxUses: 1, usedCount: 1 })
    const userId = randomUUID()

    join(userId, teamId, MEMBER)

    const response = await accept(userId, TOKEN)

    expect(response.status).toBe(200)
    expect(invite.usedCount).toBe(1)
  })

  test.each(INVALID_LINKS)('answers 404 NOT_FOUND to %s', async (_label, store) => {
    store()

    const response = await accept(randomUUID(), TOKEN)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(db.memberships).toHaveLength(0)
  })

  test('gives the same answer as the preview for an invalid link', async () => {
    storeInvite({ revokedAt: new Date() })

    const shown = await preview(TOKEN)
    const joined = await accept(randomUUID(), TOKEN)

    expect(joined.status).toBe(shown.status)
    expect(joined.body).toEqual(shown.body)
  })

  test('answers 400 to a token that is too long', async () => {
    const response = await accept(
      randomUUID(),
      'a'.repeat(INVITE_TOKEN_MAX_LENGTH + 1),
    )

    expect(response.status).toBe(400)
  })

  test('answers 429 over the limit of one address', async () => {
    storeInvite({ maxUses: null })

    for (let call = 0; call < ACCEPT_LIMIT; call += 1) {
      await accept(randomUUID(), TOKEN)
    }

    const response = await accept(randomUUID(), TOKEN)

    expect(response.status).toBe(429)
    expect(response.headers['retry-after']).toBeDefined()
  })
})
