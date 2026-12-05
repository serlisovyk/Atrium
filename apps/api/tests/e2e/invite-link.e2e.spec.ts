import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  acceptInviteResponseSchema,
  errorResponseSchema,
  INVITE_TOKEN_MAX_LENGTH,
  invitePreviewResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { setupApp } from '@shared/setup'
import { hashToken } from '@shared/utils'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const MAX_USES_FIELD = 'maxUses-field-reference'

const TOKEN = 'a-valid-token'

const PREVIEW_LIMIT = 30

const ACCEPT_LIMIT = 10

interface StoredWorkspace {
  id: string
  name: string
  slug: string
}

interface StoredMembership {
  userId: string
  workspaceId: string
  role: WorkspaceRole
}

interface StoredInvite {
  id: string
  workspaceId: string
  tokenHash: string
  role: WorkspaceRole
  expiresAt: Date
  maxUses: number | null
  usedCount: number
  revokedAt: Date | null
}

interface InviteWhere {
  id?: string
  tokenHash?: string
  revokedAt?: null
  expiresAt?: { gt: Date }
  OR?: [{ maxUses: null }, { usedCount: { lt: string } }]
}

const workspaces = new Map<string, StoredWorkspace>()

const memberships: StoredMembership[] = []

const invites: StoredInvite[] = []

function matches(invite: StoredInvite, where: InviteWhere) {
  const isWithinUses =
    !where.OR || invite.maxUses === null || invite.usedCount < invite.maxUses

  return (
    (where.id === undefined || invite.id === where.id) &&
    (where.tokenHash === undefined || invite.tokenHash === where.tokenHash) &&
    (where.revokedAt === undefined || invite.revokedAt === where.revokedAt) &&
    (where.expiresAt === undefined || invite.expiresAt > where.expiresAt.gt) &&
    isWithinUses
  )
}

const fakePrisma = {
  invite: {
    fields: { maxUses: MAX_USES_FIELD },
    findUnique: vi.fn(({ where }: { where: InviteWhere }) => {
      const invite = invites.find((stored) => matches(stored, where))

      if (!invite) return Promise.resolve(null)

      return Promise.resolve({
        ...invite,
        workspace: workspaces.get(invite.workspaceId),
      })
    }),
    findFirst: vi.fn(({ where }: { where: InviteWhere }) => {
      const invite = invites.find((stored) => matches(stored, where))

      if (!invite) return Promise.resolve(null)

      return Promise.resolve({
        role: invite.role,
        workspace: workspaces.get(invite.workspaceId),
      })
    }),
    updateMany: vi.fn(
      ({
        where,
        data,
      }: {
        where: InviteWhere
        data: { usedCount: { increment: number } }
      }) => {
        const found = invites.filter((invite) => matches(invite, where))

        for (const invite of found) invite.usedCount += data.usedCount.increment

        return Promise.resolve({ count: found.length })
      },
    ),
  },
  membership: {
    createMany: vi.fn(({ data }: { data: StoredMembership[] }) => {
      const added = data.filter(
        (row) =>
          !memberships.some(
            ({ userId, workspaceId }) =>
              userId === row.userId && workspaceId === row.workspaceId,
          ),
      )

      memberships.push(...added)

      return Promise.resolve({ count: added.length })
    }),
  },
  $transaction: vi.fn(
    async (run: (client: unknown) => Promise<unknown>): Promise<unknown> => {
      const savedMemberships = [...memberships]
      const savedUses = invites.map(({ usedCount }) => usedCount)

      try {
        return await run(fakePrisma)
      } catch (error) {
        memberships.splice(0, memberships.length, ...savedMemberships)
        invites.forEach((invite, index) => {
          invite.usedCount = savedUses[index] ?? invite.usedCount
        })

        throw error
      }
    },
  ),
}

const throttlerStorage = new ThrottlerStorageService()

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function seedTeam() {
  teamId = randomUUID()

  workspaces.set(teamId, { id: teamId, name: 'Team of Ada', slug: 'team' })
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
    revokedAt: null,
    ...change,
  }

  invites.push(invite)

  return invite
}

function preview(token: string) {
  return request(server).get(`/api/v1/invites/${token}`)
}

async function accept(userId: string, token: string) {
  const accessToken = await jwtService.signAsync({ sub: userId, sid: randomUUID() })

  return request(server)
    .post(`/api/v1/invites/${token}/accept`)
    .set('Authorization', `Bearer ${accessToken}`)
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
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)
    .compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  jwtService = app.get(JwtService, { strict: false })
  server = app.getHttpServer()
})

afterAll(async () => {
  await app.close()
})

beforeEach(() => {
  workspaces.clear()
  memberships.length = 0
  invites.length = 0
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
      invites.length = 0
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
    expect(memberships).toHaveLength(0)
  })

  test('adds the user with the role of the link and spends a use', async () => {
    const invite = storeInvite({ role: GUEST, maxUses: 3 })
    const userId = randomUUID()

    const response = await accept(userId, TOKEN)

    expect(response.status).toBe(200)
    expect(acceptInviteResponseSchema.parse(response.body)).toEqual({
      workspaceSlug: 'team',
    })
    expect(memberships).toEqual([{ userId, workspaceId: teamId, role: GUEST }])
    expect(invite.usedCount).toBe(1)
  })

  test('answers the slug to a member and changes neither the role nor the count', async () => {
    const invite = storeInvite({ role: GUEST })
    const userId = randomUUID()

    memberships.push({ userId, workspaceId: teamId, role: OWNER })

    const response = await accept(userId, TOKEN)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaceSlug: 'team' })
    expect(memberships).toEqual([{ userId, workspaceId: teamId, role: OWNER }])
    expect(invite.usedCount).toBe(0)
  })

  test('answers the slug to a member who opens a link that is used up', async () => {
    const invite = storeInvite({ maxUses: 1, usedCount: 1 })
    const userId = randomUUID()

    memberships.push({ userId, workspaceId: teamId, role: MEMBER })

    const response = await accept(userId, TOKEN)

    expect(response.status).toBe(200)
    expect(invite.usedCount).toBe(1)
  })

  test.each(INVALID_LINKS)('answers 404 NOT_FOUND to %s', async (_label, store) => {
    store()

    const response = await accept(randomUUID(), TOKEN)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(memberships).toHaveLength(0)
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
