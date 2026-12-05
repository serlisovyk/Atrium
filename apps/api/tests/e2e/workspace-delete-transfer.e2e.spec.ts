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

const workspaces = new Map<string, StoredWorkspace>()

const memberships: StoredMembership[] = []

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
