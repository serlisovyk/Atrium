import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  errorResponseSchema,
  memberResponseSchema,
  membersResponseSchema,
  WORKSPACE_ROLE,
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

const MEMBERS_PATH = `/api/v1/workspaces/${SLUG}/members`

interface StoredUser {
  id: string
  name: string
  email: string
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
  createdAt: Date
}

interface MembershipKey {
  userId: string
  workspaceId: string
  role?: WorkspaceRole
}

const users = new Map<string, StoredUser>()

const memberships: StoredMembership[] = []

const workspaces = new Map<string, StoredWorkspace>()

function toRow({ role, createdAt, userId }: StoredMembership) {
  return { role, createdAt, userId, user: users.get(userId) }
}

function matches(membership: StoredMembership, where: MembershipKey) {
  return (
    membership.userId === where.userId &&
    membership.workspaceId === where.workspaceId &&
    (where.role === undefined || membership.role === where.role)
  )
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
    findMany: vi.fn(({ where }: { where: { workspaceId: string } }) => {
      const rows = memberships
        .filter(({ workspaceId }) => workspaceId === where.workspaceId)
        .toSorted(
          (a, b) =>
            ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
            a.createdAt.getTime() - b.createdAt.getTime(),
        )

      return Promise.resolve(rows.map(toRow))
    }),
    findUnique: vi.fn(
      ({
        where,
      }: {
        where: { userId_workspaceId: { userId: string; workspaceId: string } }
      }) => {
        const membership = memberships.find((stored) =>
          matches(stored, where.userId_workspaceId),
        )

        return Promise.resolve(membership ? toRow(membership) : null)
      },
    ),
    updateMany: vi.fn(
      ({ where, data }: { where: MembershipKey; data: { role: WorkspaceRole } }) => {
        const found = memberships.filter((stored) => matches(stored, where))

        for (const membership of found) membership.role = data.role

        return Promise.resolve({ count: found.length })
      },
    ),
    deleteMany: vi.fn(({ where }: { where: MembershipKey }) => {
      const kept = memberships.filter((stored) => !matches(stored, where))
      const count = memberships.length - kept.length

      memberships.splice(0, memberships.length, ...kept)

      return Promise.resolve({ count })
    }),
  },
}

let app: INestApplication
let jwtService: JwtService
let server: App
let teamId: string
let clock = 0

function createUser(name: string) {
  const user = { id: randomUUID(), name, email: `${name.toLowerCase()}@example.com` }

  users.set(user.id, user)

  return user
}

function createWorkspace(slug: string) {
  const workspace = { id: randomUUID(), name: slug, slug, createdAt: new Date() }

  workspaces.set(workspace.id, workspace)

  return workspace
}

function join(userId: string, workspaceId: string, role: WorkspaceRole) {
  clock += 1

  memberships.push({ userId, workspaceId, role, createdAt: new Date(clock * 1000) })
}

function roleOf(userId: string, workspaceId = teamId) {
  return memberships.find(
    (membership) =>
      membership.userId === userId && membership.workspaceId === workspaceId,
  )?.role
}

// A workspace with one user per role: every cell of the matrix has an actor and a target.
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

async function send(
  method: 'get' | 'patch' | 'delete',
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
  clock = 0
  fakePrisma.membership.deleteMany.mockClear()
})

describe('GET /api/v1/workspaces/:slug/members', () => {
  test.each(ROLE_ORDER)('lists the members for a %s', async (role) => {
    const team = seedTeam()

    const response = await send('get', team[role].id, MEMBERS_PATH)

    const { members } = membersResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(members.map((member) => member.role)).toEqual(ROLE_ORDER)
  })

  test('answers the public fields of every member and nothing else', async () => {
    const team = seedTeam()

    const response = await send('get', team[GUEST].id, MEMBERS_PATH)

    expect(response.body.members[0]).toEqual({
      userId: team[OWNER].id,
      name: 'Owen',
      email: 'owen@example.com',
      role: OWNER,
      joinedAt: new Date(1000).toISOString(),
    })
  })

  test('sorts by role, then by the joining date', async () => {
    const team = seedTeam()
    const early = createUser('Early')
    const late = createUser('Late')
    join(late.id, teamId, MEMBER)
    join(early.id, teamId, MEMBER)

    const response = await send('get', team[OWNER].id, MEMBERS_PATH)

    const names = membersResponseSchema
      .parse(response.body)
      .members.map(({ name }) => name)

    expect(names).toEqual(['Owen', 'Alice', 'Mia', 'Late', 'Early', 'Gus'])
  })

  test('answers 404 to a non-member, as to a missing workspace', async () => {
    seedTeam()
    const stranger = createUser('Stranger')

    const foreign = await send('get', stranger.id, MEMBERS_PATH)
    const missing = await send(
      'get',
      stranger.id,
      '/api/v1/workspaces/nothing/members',
    )

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(MEMBERS_PATH)

    expect(response.status).toBe(401)
  })
})

describe('PATCH /api/v1/workspaces/:slug/members/:userId', () => {
  test('lets the owner give every role to a member', async () => {
    const team = seedTeam()

    for (const role of [ADMIN, GUEST, MEMBER]) {
      const response = await send(
        'patch',
        team[OWNER].id,
        `${MEMBERS_PATH}/${team[MEMBER].id}`,
        { role },
      )

      const { member } = memberResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(member).toMatchObject({ userId: team[MEMBER].id, role })
      expect(roleOf(team[MEMBER].id)).toBe(role)
    }
  })

  test('lets the owner change an admin', async () => {
    const team = seedTeam()

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[ADMIN].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(200)
    expect(roleOf(team[ADMIN].id)).toBe(GUEST)
  })

  test.each([MEMBER, GUEST])('lets an admin make a %s a guest', async (target) => {
    const team = seedTeam()

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[target].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(200)
    expect(roleOf(team[target].id)).toBe(GUEST)
  })

  test('answers 403 FORBIDDEN to an admin who changes the owner', async () => {
    const team = seedTeam()

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[OWNER].id}`,
      { role: MEMBER },
    )

    expect(response.status).toBe(403)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    expect(roleOf(team[OWNER].id)).toBe(OWNER)
  })

  test('answers 403 FORBIDDEN to an admin who changes another admin', async () => {
    const team = seedTeam()
    const other = createUser('Other')
    join(other.id, teamId, ADMIN)

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${other.id}`,
      { role: MEMBER },
    )

    expect(response.status).toBe(403)
    expect(roleOf(other.id)).toBe(ADMIN)
  })

  test('answers 403 FORBIDDEN to an admin who makes a member an admin', async () => {
    const team = seedTeam()

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      { role: ADMIN },
    )

    expect(response.status).toBe(403)
    expect(roleOf(team[MEMBER].id)).toBe(MEMBER)
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'answers 403 FORBIDDEN to a %s who changes themselves',
    async (role) => {
      const team = seedTeam()

      const response = await send(
        'patch',
        team[role].id,
        `${MEMBERS_PATH}/${team[role].id}`,
        { role: role === GUEST ? MEMBER : GUEST },
      )

      expect(response.status).toBe(403)
      expect(roleOf(team[role].id)).toBe(role)
    },
  )

  test.each([MEMBER, GUEST])('answers 403 FORBIDDEN to a %s', async (role) => {
    const team = seedTeam()
    const other = createUser('Other')
    join(other.id, teamId, GUEST)

    const response = await send(
      'patch',
      team[role].id,
      `${MEMBERS_PATH}/${other.id}`,
      { role: MEMBER },
    )

    expect(response.status).toBe(403)
    expect(roleOf(other.id)).toBe(GUEST)
  })

  test.each([OWNER, ADMIN])(
    'answers 400 to the role owner from an %s',
    async (actor) => {
      const team = seedTeam()

      const response = await send(
        'patch',
        team[actor].id,
        `${MEMBERS_PATH}/${team[MEMBER].id}`,
        { role: OWNER },
      )

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(400)
      expect(error.code).toBe('VALIDATION_FAILED')
      expect(error.details).toEqual({ role: 'INVALID' })
      expect(roleOf(team[MEMBER].id)).toBe(MEMBER)
    },
  )

  test.each([
    ['an empty body', {}],
    ['an unknown role', { role: 'boss' }],
  ])('answers 400 to %s', async (_label, body) => {
    const team = seedTeam()

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      body,
    )

    expect(response.status).toBe(400)
  })

  test('answers 400 to a user id that is not a uuid', async () => {
    const team = seedTeam()

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/not-a-uuid`,
      { role: MEMBER },
    )

    expect(response.status).toBe(400)
  })

  test('answers 404 for a user who is not in the workspace, whoever asks', async () => {
    const team = seedTeam()
    const outsider = createUser('Outsider')

    for (const role of ROLE_ORDER) {
      const response = await send(
        'patch',
        team[role].id,
        `${MEMBERS_PATH}/${outsider.id}`,
        { role: MEMBER },
      )

      expect(response.status).toBe(404)
    }
  })

  test('answers 404 for a member of another workspace', async () => {
    const team = seedTeam()
    const foreignMember = createUser('Foreign')
    const foreign = createWorkspace('other')
    join(foreignMember.id, foreign.id, MEMBER)

    const response = await send(
      'patch',
      team[OWNER].id,
      `${MEMBERS_PATH}/${foreignMember.id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(404)
    expect(roleOf(foreignMember.id, foreign.id)).toBe(MEMBER)
  })

  test('answers 404 to a stranger of the workspace, never 403', async () => {
    const team = seedTeam()
    const stranger = createUser('Stranger')

    const response = await send(
      'patch',
      stranger.id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(404)
    expect(roleOf(team[MEMBER].id)).toBe(MEMBER)
  })

  test('writes only while the target still has the role that was read', async () => {
    const team = seedTeam()

    fakePrisma.membership.findUnique.mockImplementationOnce(() => {
      const target = memberships.find(({ userId }) => userId === team[MEMBER].id)

      if (!target) return Promise.resolve(null)

      const row = toRow(target)

      // The target is promoted between the read and the write.
      target.role = ADMIN

      return Promise.resolve(row)
    })

    const response = await send(
      'patch',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[MEMBER].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(404)
    expect(roleOf(team[MEMBER].id)).toBe(ADMIN)
  })
})

describe('DELETE /api/v1/workspaces/:slug/members/:userId', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets the owner remove a %s', async (target) => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[target].id}`,
    )

    expect(response.status).toBe(204)
    expect(response.text).toBe('')
    expect(roleOf(team[target].id)).toBeUndefined()
  })

  test.each([MEMBER, GUEST])('lets an admin remove a %s', async (target) => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[ADMIN].id,
      `${MEMBERS_PATH}/${team[target].id}`,
    )

    expect(response.status).toBe(204)
    expect(roleOf(team[target].id)).toBeUndefined()
  })

  test('answers 403 FORBIDDEN to an admin who removes the owner or another admin', async () => {
    const team = seedTeam()
    const other = createUser('Other')
    join(other.id, teamId, ADMIN)

    for (const target of [team[OWNER].id, other.id]) {
      const response = await send(
        'delete',
        team[ADMIN].id,
        `${MEMBERS_PATH}/${target}`,
      )

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    }

    expect(roleOf(team[OWNER].id)).toBe(OWNER)
    expect(roleOf(other.id)).toBe(ADMIN)
  })

  test.each([MEMBER, GUEST])(
    'answers 403 FORBIDDEN to a %s who removes another member',
    async (role) => {
      const team = seedTeam()
      const other = createUser('Other')
      join(other.id, teamId, GUEST)

      const response = await send(
        'delete',
        team[role].id,
        `${MEMBERS_PATH}/${other.id}`,
      )

      expect(response.status).toBe(403)
      expect(roleOf(other.id)).toBe(GUEST)
    },
  )

  test('answers 400 to a user id that is not a uuid', async () => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, `${MEMBERS_PATH}/nope`)

    expect(response.status).toBe(400)
  })

  test('answers 404 for a user who is not in the workspace', async () => {
    const team = seedTeam()
    const outsider = createUser('Outsider')

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${outsider.id}`,
    )

    expect(response.status).toBe(404)
  })

  test('answers 404 to a stranger of the workspace and removes nobody', async () => {
    const team = seedTeam()
    const stranger = createUser('Stranger')

    const response = await send(
      'delete',
      stranger.id,
      `${MEMBERS_PATH}/${team[GUEST].id}`,
    )

    expect(response.status).toBe(404)
    expect(memberships).toHaveLength(4)
  })

  test('answers 409 OWNER_CANNOT_LEAVE to the owner who removes themselves by id', async () => {
    const team = seedTeam()

    const response = await send(
      'delete',
      team[OWNER].id,
      `${MEMBERS_PATH}/${team[OWNER].id}`,
    )

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'OWNER_CANNOT_LEAVE',
    )
    expect(roleOf(team[OWNER].id)).toBe(OWNER)
  })

  test.each([ADMIN, MEMBER, GUEST])(
    'lets a %s leave by their own id',
    async (role) => {
      const team = seedTeam()

      const response = await send(
        'delete',
        team[role].id,
        `${MEMBERS_PATH}/${team[role].id}`,
      )

      expect(response.status).toBe(204)
      expect(roleOf(team[role].id)).toBeUndefined()
    },
  )
})

describe('DELETE /api/v1/workspaces/:slug/members/me', () => {
  test.each([ADMIN, MEMBER, GUEST])('lets a %s leave', async (role) => {
    const team = seedTeam()

    const response = await send('delete', team[role].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(204)
    expect(roleOf(team[role].id)).toBeUndefined()
    expect(memberships).toHaveLength(3)
  })

  test('answers 409 OWNER_CANNOT_LEAVE to the owner, who stays the owner', async () => {
    const team = seedTeam()

    const response = await send('delete', team[OWNER].id, `${MEMBERS_PATH}/me`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('OWNER_CANNOT_LEAVE')
    expect(roleOf(team[OWNER].id)).toBe(OWNER)
    expect(memberships).toHaveLength(4)
  })

  test('is matched before :userId, not rejected as a malformed id', async () => {
    const team = seedTeam()

    const response = await send('delete', team[GUEST].id, `${MEMBERS_PATH}/me`)

    expect(response.status).toBe(204)
    expect(fakePrisma.membership.deleteMany).toHaveBeenCalledWith({
      where: { userId: team[GUEST].id, workspaceId: teamId, role: GUEST },
    })
  })

  test('answers 404 to a non-member and 401 without a token', async () => {
    seedTeam()
    const stranger = createUser('Stranger')

    const foreign = await send('delete', stranger.id, `${MEMBERS_PATH}/me`)
    const anonymous = await request(server).delete(`${MEMBERS_PATH}/me`)

    expect(foreign.status).toBe(404)
    expect(anonymous.status).toBe(401)
  })
})
