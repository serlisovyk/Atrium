import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  createInviteResponseSchema,
  errorResponseSchema,
  invitesResponseSchema,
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

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const ROLE_ORDER: WorkspaceRole[] = [OWNER, ADMIN, MEMBER, GUEST]

const SLUG = 'team'

const INVITES_PATH = `/api/v1/workspaces/${SLUG}/invites`

const MAX_USES_FIELD = 'maxUses-field-reference'

const CLOCK_TOLERANCE_MS = 5000

interface StoredUser {
  id: string
  name: string
}

interface StoredWorkspace {
  id: string
  name: string
  slug: string
  createdAt: Date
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
  createdById: string
  revokedAt: Date | null
  createdAt: Date
}

interface InviteWhere {
  id?: string
  workspaceId: string
  revokedAt: null
  expiresAt: { gt: Date }
  OR: [{ maxUses: null }, { usedCount: { lt: string } }]
}

type InviteData = Omit<StoredInvite, 'id' | 'usedCount' | 'revokedAt' | 'createdAt'>

const users = new Map<string, StoredUser>()

const memberships: StoredMembership[] = []

const workspaces = new Map<string, StoredWorkspace>()

const invites: StoredInvite[] = []

function isActive(invite: StoredInvite, where: InviteWhere) {
  const [, limited] = where.OR

  const isWithinUses =
    invite.maxUses === null ||
    (limited.usedCount.lt === MAX_USES_FIELD && invite.usedCount < invite.maxUses)

  return (
    invite.workspaceId === where.workspaceId &&
    (where.id === undefined || invite.id === where.id) &&
    invite.revokedAt === where.revokedAt &&
    invite.expiresAt > where.expiresAt.gt &&
    isWithinUses
  )
}

function toRow(invite: StoredInvite) {
  const { id, role, expiresAt, maxUses, usedCount, createdAt, createdById } = invite

  return {
    id,
    role,
    expiresAt,
    maxUses,
    usedCount,
    createdAt,
    createdBy: users.get(createdById),
  }
}

const fakePrisma = {
  membership: {
    findFirst: vi.fn(
      ({ where }: { where: { userId: string; workspace: { slug: string } } }) => {
        const membership = memberships.find(
          ({ userId, workspaceId }) =>
            userId === where.userId &&
            workspaces.get(workspaceId)?.slug === where.workspace.slug,
        )

        if (!membership) return Promise.resolve(null)

        return Promise.resolve({
          role: membership.role,
          workspace: workspaces.get(membership.workspaceId),
        })
      },
    ),
  },
  invite: {
    fields: { maxUses: MAX_USES_FIELD },
    create: vi.fn(({ data }: { data: InviteData }) => {
      const invite = {
        ...data,
        id: randomUUID(),
        usedCount: 0,
        revokedAt: null,
        createdAt: new Date(),
      }

      invites.push(invite)

      return Promise.resolve(toRow(invite))
    }),
    findMany: vi.fn(({ where }: { where: InviteWhere }) =>
      Promise.resolve(
        invites
          .filter((invite) => isActive(invite, where))
          .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map(toRow),
      ),
    ),
    findFirst: vi.fn(({ where }: { where: InviteWhere }) => {
      const invite = invites.find((stored) => isActive(stored, where))

      return Promise.resolve(invite ? toRow(invite) : null)
    }),
    updateMany: vi.fn(
      ({ where, data }: { where: InviteWhere; data: { revokedAt: Date } }) => {
        const found = invites.filter((invite) => isActive(invite, where))

        for (const invite of found) invite.revokedAt = data.revokedAt

        return Promise.resolve({ count: found.length })
      },
    ),
  },
}

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string
let invitesStored = 0

function createUser(name: string) {
  const user = { id: randomUUID(), name }

  users.set(user.id, user)

  return user
}

function createWorkspace(slug: string) {
  const workspace = { id: randomUUID(), name: slug, slug, createdAt: new Date() }

  workspaces.set(workspace.id, workspace)

  return workspace
}

function join(userId: string, workspaceId: string, role: WorkspaceRole) {
  memberships.push({ userId, workspaceId, role })
}

function seedTeam() {
  teamId = createWorkspace(SLUG).id

  const byRole = {
    [OWNER]: createUser('Owen'),
    [ADMIN]: createUser('Alice'),
    [MEMBER]: createUser('Mia'),
    [GUEST]: createUser('Gus'),
  }

  for (const role of ROLE_ORDER) join(byRole[role].id, teamId, role)

  return byRole
}

function storeInvite(change: Partial<StoredInvite> & { createdById: string }) {
  invitesStored += 1

  const invite: StoredInvite = {
    id: randomUUID(),
    workspaceId: teamId,
    tokenHash: hashToken(randomUUID()),
    role: MEMBER,
    expiresAt: new Date(Date.now() + MS_PER_DAY),
    maxUses: 1,
    usedCount: 0,
    revokedAt: null,
    createdAt: new Date(Date.now() - 100_000 + invitesStored * 1000),
    ...change,
  }

  invites.push(invite)

  return invite
}

async function send(
  method: 'get' | 'post' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  const token = await jwtService.signAsync({ sub: userId, sid: randomUUID() })

  const pending = request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)

  return body ? pending.send(body) : pending
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(fakePrisma)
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
  users.clear()
  memberships.length = 0
  workspaces.clear()
  invites.length = 0
  invitesStored = 0
})

describe('POST /api/v1/workspaces/:slug/invites', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets the owner invite as %s', async (role) => {
    const team = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, { role })

    const { invite, token } = createInviteResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(invite).toMatchObject({
      role,
      usedCount: 0,
      createdBy: { id: team[OWNER].id, name: 'Owen' },
    })
    expect(token.length).toBeGreaterThan(0)
    expect(invites).toHaveLength(1)
  })

  test.each([MEMBER, GUEST])('lets an admin invite as %s', async (role) => {
    const team = seedTeam()

    const response = await send('post', team[ADMIN].id, INVITES_PATH, { role })

    expect(response.status).toBe(201)
    expect(invites[0]).toMatchObject({ role, createdById: team[ADMIN].id })
  })

  test('answers 403 FORBIDDEN to an admin who invites as admin, and stores nothing', async () => {
    const team = seedTeam()

    const response = await send('post', team[ADMIN].id, INVITES_PATH, {
      role: ADMIN,
    })

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(invites).toHaveLength(0)
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const team = seedTeam()

    const response = await send('post', team[actor].id, INVITES_PATH, {
      role: GUEST,
    })

    expect(response.status).toBe(403)
    expect(invites).toHaveLength(0)
  })

  test.each([OWNER, ADMIN])(
    'answers 400 to the role owner from the %s',
    async (actor) => {
      const team = seedTeam()

      const response = await send('post', team[actor].id, INVITES_PATH, {
        role: OWNER,
      })

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(400)
      expect(error.code).toBe('VALIDATION_FAILED')
      expect(error.details).toEqual({ role: 'INVALID' })
      expect(invites).toHaveLength(0)
    },
  )

  test('expires in seven days and allows one use by default', async () => {
    const team = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: MEMBER,
    })

    const { invite } = createInviteResponseSchema.parse(response.body)
    const lifetime = Date.parse(invite.expiresAt) - Date.parse(invite.createdAt)

    expect(invite.maxUses).toBe(1)
    expect(Math.abs(lifetime - 7 * MS_PER_DAY)).toBeLessThan(CLOCK_TOLERANCE_MS)
  })

  test.each([1, 7, 30])('expires in %i days when asked', async (days) => {
    const team = seedTeam()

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
    const team = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: GUEST,
      maxUses: null,
    })

    expect(response.status).toBe(201)
    expect(response.body.invite.maxUses).toBeNull()
    expect(invites[0]?.maxUses).toBeNull()
  })

  test('keeps only the hash of the token', async () => {
    const team = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, {
      role: MEMBER,
    })

    const { token } = createInviteResponseSchema.parse(response.body)

    expect(invites[0]?.tokenHash).toBe(hashToken(token))
    expect(JSON.stringify(invites)).not.toContain(token)
    expect(JSON.stringify(response.body.invite)).not.toContain(token)
    expect(Object.keys(response.body.invite)).not.toContain('tokenHash')
  })

  test('answers another token every time', async () => {
    const team = seedTeam()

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
    const team = seedTeam()

    const response = await send('post', team[OWNER].id, INVITES_PATH, body)

    expect(response.status).toBe(400)
    expect(Object.keys(response.body.error.details)).toEqual([field])
    expect(invites).toHaveLength(0)
  })

  test('answers 404 to a stranger of the workspace, never 403', async () => {
    seedTeam()
    const stranger = createUser('Stranger')

    const response = await send('post', stranger.id, INVITES_PATH, { role: GUEST })

    expect(response.status).toBe(404)
    expect(invites).toHaveLength(0)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).post(INVITES_PATH).send({ role: 'guest' })

    expect(response.status).toBe(401)
  })
})

describe('GET /api/v1/workspaces/:slug/invites', () => {
  test.each([OWNER, ADMIN])('lists the active invites for the %s', async (actor) => {
    const team = seedTeam()
    storeInvite({ createdById: team[OWNER].id, role: ADMIN })
    storeInvite({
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
    const team = seedTeam()

    const response = await send('get', team[OWNER].id, INVITES_PATH)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ invites: [] })
  })

  test('leaves out revoked, expired and used-up invites', async () => {
    const team = seedTeam()
    const active = storeInvite({ createdById: team[OWNER].id })
    storeInvite({ createdById: team[OWNER].id, revokedAt: new Date() })
    storeInvite({
      createdById: team[OWNER].id,
      expiresAt: new Date(Date.now() - 1),
    })
    storeInvite({ createdById: team[OWNER].id, maxUses: 1, usedCount: 1 })
    const unlimited = storeInvite({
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
    const team = seedTeam()
    const foreign = createWorkspace('other')
    storeInvite({ createdById: team[OWNER].id, workspaceId: foreign.id })

    const response = await send('get', team[OWNER].id, INVITES_PATH)

    expect(response.body).toEqual({ invites: [] })
  })

  test('answers no token and no hash', async () => {
    const team = seedTeam()
    const stored = storeInvite({ createdById: team[OWNER].id })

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
    const team = seedTeam()
    storeInvite({ createdById: team[OWNER].id })

    const response = await send('get', team[actor].id, INVITES_PATH)

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
  })

  test('answers 404 to a stranger, as to a missing workspace', async () => {
    const team = seedTeam()
    storeInvite({ createdById: team[OWNER].id })
    const stranger = createUser('Stranger')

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

describe('DELETE /api/v1/workspaces/:slug/invites/:id', () => {
  test.each([ADMIN, MEMBER, GUEST])(
    'lets the owner revoke an invite as %s',
    async (role) => {
      const team = seedTeam()
      const invite = storeInvite({ createdById: team[ADMIN].id, role })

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
      const team = seedTeam()
      const invite = storeInvite({ createdById: team[OWNER].id, role })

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
    const team = seedTeam()
    const invite = storeInvite({ createdById: team[OWNER].id, role: ADMIN })

    const response = await send(
      'delete',
      team[ADMIN].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(invite.revokedAt).toBeNull()
  })

  test('removes the invite from the list', async () => {
    const team = seedTeam()
    const kept = storeInvite({ createdById: team[OWNER].id })
    const revoked = storeInvite({ createdById: team[OWNER].id })

    await send('delete', team[OWNER].id, `${INVITES_PATH}/${revoked.id}`)
    const response = await send('get', team[OWNER].id, INVITES_PATH)

    const ids = invitesResponseSchema
      .parse(response.body)
      .invites.map(({ id }) => id)

    expect(ids).toEqual([kept.id])
  })

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (actor) => {
    const team = seedTeam()
    const invite = storeInvite({ createdById: team[OWNER].id })

    const response = await send(
      'delete',
      team[actor].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(403)
    expect(invite.revokedAt).toBeNull()
  })

  test('answers 400 to an id that is not a uuid', async () => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, `${INVITES_PATH}/nope`)

    expect(response.status).toBe(400)
  })

  test('answers 404 for an id that does not exist', async () => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${randomUUID()}`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 for an invite of another workspace, and keeps it', async () => {
    const team = seedTeam()
    const foreign = createWorkspace('other')
    const invite = storeInvite({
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
    const team = seedTeam()
    const invite = storeInvite({ createdById: team[OWNER].id, ...change })

    const response = await send(
      'delete',
      team[OWNER].id,
      `${INVITES_PATH}/${invite.id}`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 to a stranger of the workspace and revokes nothing', async () => {
    const team = seedTeam()
    const invite = storeInvite({ createdById: team[OWNER].id })
    const stranger = createUser('Stranger')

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
