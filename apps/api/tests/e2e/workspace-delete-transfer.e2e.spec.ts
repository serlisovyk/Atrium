import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  errorResponseSchema,
  WORKSPACE_ROLE,
  workspaceResponseSchema,
  type WorkspaceRole,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const ROLE_ORDER: WorkspaceRole[] = [OWNER, ADMIN, MEMBER, GUEST]

const SLUG = 'team'

const NAME = 'Our Team'

const WORKSPACE_PATH = `/api/v1/workspaces/${SLUG}`

const TRANSFER_PATH = `${WORKSPACE_PATH}/transfer`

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

interface MembershipFilter {
  userId: string
  workspaceId: string
  role: WorkspaceRole | { not: WorkspaceRole }
}

function hasRole(role: WorkspaceRole, filter: MembershipFilter['role']) {
  return typeof filter === 'string' ? role === filter : role !== filter.not
}

const workspaces = new Map<string, StoredWorkspace>()

const memberships: StoredMembership[] = []

const fakePrisma = {
  $transaction: vi.fn(async (run: (transaction: unknown) => Promise<unknown>) => {
    const snapshot = memberships.map((membership) => ({ ...membership }))

    try {
      return await run(fakePrisma)
    } catch (error) {
      memberships.splice(0, memberships.length, ...snapshot)

      throw error
    }
  }),
  membership: {
    updateMany: vi.fn(
      ({
        where,
        data,
      }: {
        where: MembershipFilter
        data: { role: WorkspaceRole }
      }) => {
        const found = memberships.filter(
          (stored) =>
            stored.userId === where.userId &&
            stored.workspaceId === where.workspaceId &&
            hasRole(stored.role, where.role),
        )

        for (const membership of found) membership.role = data.role

        return Promise.resolve({ count: found.length })
      },
    ),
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
  workspace: {
    delete: vi.fn(({ where }: { where: { id: string } }) => {
      workspaces.delete(where.id)

      const kept = memberships.filter(({ workspaceId }) => workspaceId !== where.id)

      memberships.splice(0, memberships.length, ...kept)

      return Promise.resolve({ id: where.id })
    }),
  },
}

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string

function rolesOf() {
  return Object.fromEntries(memberships.map(({ userId, role }) => [userId, role]))
}

function countOwners() {
  return memberships.filter(({ role }) => role === OWNER).length
}

function createUser() {
  return { id: randomUUID() }
}

function seedTeam() {
  teamId = randomUUID()

  workspaces.set(teamId, {
    id: teamId,
    name: NAME,
    slug: SLUG,
    createdAt: new Date(),
  })

  const byRole = {
    [OWNER]: createUser(),
    [ADMIN]: createUser(),
    [MEMBER]: createUser(),
    [GUEST]: createUser(),
  }

  for (const role of ROLE_ORDER) {
    memberships.push({ userId: byRole[role].id, workspaceId: teamId, role })
  }

  return byRole
}

async function send(
  method: 'delete' | 'post',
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
  workspaces.clear()
  memberships.length = 0
  fakePrisma.workspace.delete.mockClear()
})

describe('DELETE /api/v1/workspaces/:slug', () => {
  test('deletes the workspace for the owner who confirms its name', async () => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, WORKSPACE_PATH, {
      name: NAME,
    })

    expect(response.status).toBe(204)
    expect(response.body).toEqual({})
    expect(workspaces.size).toBe(0)
    expect(memberships).toHaveLength(0)
  })

  test.each([ADMIN, MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const team = seedTeam()

    const response = await send('delete', team[role].id, WORKSPACE_PATH, {
      name: NAME,
    })

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(fakePrisma.workspace.delete).not.toHaveBeenCalled()
  })

  test.each([
    ['a wrong name', { name: 'Other' }, 'INVALID'],
    ['a name in another case', { name: 'our team' }, 'INVALID'],
    ['an empty name', { name: '' }, 'REQUIRED'],
    ['no name', {}, 'REQUIRED'],
  ])('answers 400 to %s and deletes nothing', async (_label, body, code) => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, WORKSPACE_PATH, body)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { name: code },
    })
    expect(workspaces.size).toBe(1)
    expect(fakePrisma.workspace.delete).not.toHaveBeenCalled()
  })

  test('answers 404 to a non-member, as to a missing workspace', async () => {
    seedTeam()
    const stranger = createUser()

    const foreign = await send('delete', stranger.id, WORKSPACE_PATH, { name: NAME })
    const missing = await send('delete', stranger.id, '/api/v1/workspaces/nothing', {
      name: NAME,
    })

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
    expect(workspaces.size).toBe(1)
  })

  test('answers 404 to every former member afterwards', async () => {
    const team = seedTeam()

    await send('delete', team[OWNER].id, WORKSPACE_PATH, { name: NAME })

    for (const role of ROLE_ORDER) {
      const response = await send('delete', team[role].id, WORKSPACE_PATH, {
        name: NAME,
      })

      expect(response.status).toBe(404)
    }
  })

  test('answers 401 without a token', async () => {
    const response = await request(server)
      .delete(WORKSPACE_PATH)
      .send({ name: NAME })

    expect(response.status).toBe(401)
  })
})

describe('POST /api/v1/workspaces/:slug/transfer', () => {
  test.each([ADMIN, MEMBER, GUEST])(
    'makes a %s the owner and the former owner an admin',
    async (role) => {
      const team = seedTeam()

      const response = await send('post', team[OWNER].id, TRANSFER_PATH, {
        userId: team[role].id,
      })

      const { workspace } = workspaceResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(workspace).toMatchObject({ id: teamId, slug: SLUG, role: ADMIN })
      expect(rolesOf()[team[role].id]).toBe(OWNER)
      expect(rolesOf()[team[OWNER].id]).toBe(ADMIN)
      expect(countOwners()).toBe(1)
    },
  )

  test.each([ADMIN, MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const team = seedTeam()

    const response = await send('post', team[role].id, TRANSFER_PATH, {
      userId: team[role].id === team[MEMBER].id ? team[GUEST].id : team[MEMBER].id,
    })

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(rolesOf()[team[OWNER].id]).toBe(OWNER)
  })

  test('answers 404 when the user is not a member and changes nothing', async () => {
    const team = seedTeam()
    const stranger = createUser()

    const response = await send('post', team[OWNER].id, TRANSFER_PATH, {
      userId: stranger.id,
    })

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
    expect(rolesOf()[team[OWNER].id]).toBe(OWNER)
    expect(countOwners()).toBe(1)
  })

  test('answers 404 for a member of another workspace', async () => {
    const team = seedTeam()
    const other = createUser()
    const otherId = randomUUID()
    memberships.push({ userId: other.id, workspaceId: otherId, role: MEMBER })

    const response = await send('post', team[OWNER].id, TRANSFER_PATH, {
      userId: other.id,
    })

    expect(response.status).toBe(404)
    expect(rolesOf()[other.id]).toBe(MEMBER)
    expect(countOwners()).toBe(1)
  })

  test('rolls back the promotion when the caller is no longer the owner', async () => {
    const team = seedTeam()
    const [ownership] = memberships
    fakePrisma.membership.updateMany.mockImplementationOnce(({ data }) => {
      if (ownership) ownership.role = ADMIN

      const target = memberships.find(({ userId }) => userId === team[MEMBER].id)

      if (target) target.role = data.role

      return Promise.resolve({ count: 1 })
    })

    const response = await send('post', team[OWNER].id, TRANSFER_PATH, {
      userId: team[MEMBER].id,
    })

    expect(response.status).toBe(403)
    expect(rolesOf()[team[MEMBER].id]).toBe(MEMBER)
  })

  test.each([
    ['the id of the caller', (ownerId: string) => ({ userId: ownerId })],
    ['a malformed id', () => ({ userId: 'me' })],
    ['no id', () => ({})],
  ])('answers 400 to %s and changes nothing', async (_label, toBody) => {
    const team = seedTeam()

    const response = await send(
      'post',
      team[OWNER].id,
      TRANSFER_PATH,
      toBody(team[OWNER].id),
    )

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
    expect(countOwners()).toBe(1)
    expect(rolesOf()[team[OWNER].id]).toBe(OWNER)
  })

  test('answers 404 to a non-member, as to a missing workspace', async () => {
    const team = seedTeam()
    const stranger = createUser()

    const foreign = await send('post', stranger.id, TRANSFER_PATH, {
      userId: team[MEMBER].id,
    })
    const missing = await send(
      'post',
      stranger.id,
      '/api/v1/workspaces/nothing/transfer',
      {
        userId: team[MEMBER].id,
      },
    )

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
    expect(countOwners()).toBe(1)
  })

  test('lets the former owner do nothing more than an admin', async () => {
    const team = seedTeam()

    await send('post', team[OWNER].id, TRANSFER_PATH, { userId: team[MEMBER].id })

    const again = await send('post', team[OWNER].id, TRANSFER_PATH, {
      userId: team[OWNER].id,
    })
    const deletion = await send('delete', team[OWNER].id, WORKSPACE_PATH, {
      name: NAME,
    })

    expect([again.status, deletion.status]).toEqual([403, 403])
  })

  test('answers 401 without a token', async () => {
    const response = await request(server)
      .post(TRANSFER_PATH)
      .send({ userId: randomUUID() })

    expect(response.status).toBe(401)
  })
})
