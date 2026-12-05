import { randomUUID } from 'node:crypto'
import { Controller, Get } from '@nestjs/common'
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
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { Prisma, PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const WORKSPACES_PATH = '/api/v1/workspaces'

const PROBE_PATH = '/api/v1/probe'

const ADA_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const GRACE_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const STRANGER_ID = '6c1f3a52-1d3e-4a8b-9b4f-5e6d7c8b9a33'

const ALL_ROLES = Object.values(WORKSPACE_ROLE)

const EDITING_ROLES = [WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN]

const OTHER_ROLES = [WORKSPACE_ROLE.MEMBER, WORKSPACE_ROLE.GUEST]

interface StoredWorkspace {
  id: string
  name: string
  slug: string
  createdAt: Date
}

interface StoredMembership {
  userId: string
  workspaceId: string
  role: string
}

interface FindFirstArguments {
  where: { userId: string; workspace: { slug: string } }
}

interface UpdateArguments {
  where: { id: string }
  data: { name?: string; slug?: string }
}

interface UserUpdateArguments {
  where: { id: string }
  data: { lastWorkspaceId: string }
}

@Controller('probe')
class ProbeController {
  @WorkspaceMember()
  @Get(':slug')
  anyRole(@CurrentWorkspace() { workspace, role }: WorkspaceContext) {
    return { slug: workspace.slug, role }
  }

  @WorkspaceMember(WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN)
  @Get(':slug/admin')
  adminOnly(@CurrentWorkspace() { workspace }: WorkspaceContext) {
    return { slug: workspace.slug }
  }

  @WorkspaceMember()
  @Get()
  withoutSlug() {
    return { reached: true }
  }
}

const storedWorkspaces = new Map<string, StoredWorkspace>()

const storedMemberships: StoredMembership[] = []

const lastOpened = new Map<string, string>()

function findWorkspaceBySlug(slug: string) {
  return [...storedWorkspaces.values()].find((workspace) => workspace.slug === slug)
}

const fakePrisma = {
  membership: {
    findFirst: vi.fn(({ where }: FindFirstArguments) => {
      const membership = storedMemberships.find(
        ({ userId, workspaceId }) =>
          userId === where.userId &&
          storedWorkspaces.get(workspaceId)?.slug === where.workspace.slug,
      )

      if (!membership) return Promise.resolve(null)

      return Promise.resolve({
        role: membership.role,
        workspace: storedWorkspaces.get(membership.workspaceId),
      })
    }),
  },
  workspace: {
    update: vi.fn(({ where, data }: UpdateArguments) => {
      const workspace = storedWorkspaces.get(where.id)

      const holder = data.slug ? findWorkspaceBySlug(data.slug) : undefined

      if (holder && holder.id !== where.id) {
        return Promise.reject(
          new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
            code: 'P2002',
            clientVersion: 'test',
          }),
        )
      }

      if (!workspace) return Promise.reject(new Error('missing workspace'))

      Object.assign(workspace, data)

      return Promise.resolve({ ...workspace })
    }),
  },
  user: {
    update: vi.fn(({ where, data }: UserUpdateArguments) => {
      lastOpened.set(where.id, data.lastWorkspaceId)

      return Promise.resolve({ id: where.id })
    }),
  },
}

let app: INestApplication
let jwtService: JwtService
let server: App

async function tokenOf(userId: string) {
  return `Bearer ${await jwtService.signAsync({ sub: userId, sid: randomUUID() })}`
}

async function getAs(userId: string, path: string) {
  return request(server)
    .get(path)
    .set('Authorization', await tokenOf(userId))
}

async function patchAs(userId: string, slug: string, body: object) {
  return request(server)
    .patch(`${WORKSPACES_PATH}/${slug}`)
    .set('Authorization', await tokenOf(userId))
    .send(body)
}

function storeWorkspace(slug: string, name = slug) {
  const workspace = { id: randomUUID(), name, slug, createdAt: new Date() }

  storedWorkspaces.set(workspace.id, workspace)

  return workspace
}

function join(userId: string, workspaceId: string, role: string) {
  storedMemberships.push({ userId, workspaceId, role })
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [ProbeController],
  })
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
  storedWorkspaces.clear()
  storedMemberships.length = 0
  lastOpened.clear()
  fakePrisma.membership.findFirst.mockClear()
  fakePrisma.workspace.update.mockClear()
  fakePrisma.user.update.mockClear()
})

describe('WorkspaceMember', () => {
  test.each(ALL_ROLES)(
    'lets a %s of the workspace in with that role',
    async (role) => {
      const team = storeWorkspace('team')
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${PROBE_PATH}/team`)

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ slug: 'team', role })
    },
  )

  test('answers 404 NOT_FOUND to a user who is not a member', async () => {
    const team = storeWorkspace('team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await getAs(STRANGER_ID, `${PROBE_PATH}/team`)

    expect(response.status).toBe(404)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND')
  })

  test('answers a stranger and a missing workspace with the same body', async () => {
    const team = storeWorkspace('team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const foreign = await getAs(STRANGER_ID, `${PROBE_PATH}/team`)
    const missing = await getAs(STRANGER_ID, `${PROBE_PATH}/nothing-here`)

    expect(foreign.status).toBe(missing.status)
    expect(foreign.body).toEqual(missing.body)
  })

  test('answers 404 to a slug that is not a slug, without a query', async () => {
    const response = await getAs(ADA_ID, `${PROBE_PATH}/Not%20A%20Slug`)

    expect(response.status).toBe(404)
    expect(fakePrisma.membership.findFirst).not.toHaveBeenCalled()
  })

  test('answers 404 on a route without a slug', async () => {
    const response = await getAs(ADA_ID, PROBE_PATH)

    expect(response.status).toBe(404)
    expect(response.body).not.toHaveProperty('reached')
    expect(fakePrisma.membership.findFirst).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(`${PROBE_PATH}/team`)

    expect(response.status).toBe(401)
    expect(fakePrisma.membership.findFirst).not.toHaveBeenCalled()
  })

  test('looks the membership up by the user of the token and the slug', async () => {
    await getAs(ADA_ID, `${PROBE_PATH}/team`)

    expect(fakePrisma.membership.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: ADA_ID, workspace: { slug: 'team' } },
      }),
    )
  })

  test.each(EDITING_ROLES)(
    'lets a %s into a route that asks for it',
    async (role) => {
      const team = storeWorkspace('team')
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${PROBE_PATH}/team/admin`)

      expect(response.status).toBe(200)
    },
  )

  test.each(OTHER_ROLES)(
    'answers a %s on that route with 403 FORBIDDEN',
    async (role) => {
      const team = storeWorkspace('team')
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${PROBE_PATH}/team/admin`)

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
    },
  )

  test('answers a stranger on that route with 404, never 403', async () => {
    const team = storeWorkspace('team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await getAs(STRANGER_ID, `${PROBE_PATH}/team/admin`)

    expect(response.status).toBe(404)
  })
})

describe('GET /api/v1/workspaces/:slug', () => {
  test.each(ALL_ROLES)(
    'opens the workspace for a %s with their role',
    async (role) => {
      const team = storeWorkspace('team', 'Our team')
      join(ADA_ID, team.id, role)

      const response = await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)

      const { workspace } = workspaceResponseSchema.parse(response.body)

      expect(response.status).toBe(200)
      expect(workspace).toMatchObject({
        id: team.id,
        name: 'Our team',
        slug: 'team',
        role,
      })
    },
  )

  test('answers only the public fields of a workspace', async () => {
    const team = storeWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.MEMBER)

    const response = await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)

    expect(Object.keys(response.body.workspace).sort()).toEqual([
      'createdAt',
      'id',
      'name',
      'role',
      'slug',
    ])
  })

  test('remembers the workspace as the last opened one of the caller', async () => {
    const team = storeWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.MEMBER)

    await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)

    expect(lastOpened.get(ADA_ID)).toBe(team.id)
    expect(fakePrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: ADA_ID },
        data: { lastWorkspaceId: team.id },
      }),
    )
  })

  test('answers 404 to a user who is not a member and remembers nothing', async () => {
    const team = storeWorkspace('team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await getAs(STRANGER_ID, `${WORKSPACES_PATH}/team`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(404)
    expect(error.code).toBe('NOT_FOUND')
    expect(response.text).not.toContain(team.id)
    expect(lastOpened.size).toBe(0)
  })

  test('answers 404 to a slug that does not exist', async () => {
    const response = await getAs(ADA_ID, `${WORKSPACES_PATH}/nothing-here`)

    expect(response.status).toBe(404)
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(`${WORKSPACES_PATH}/team`)

    expect(response.status).toBe(401)
  })
})

describe('PATCH /api/v1/workspaces/:slug', () => {
  test.each(EDITING_ROLES)('lets a %s rename the workspace', async (role) => {
    const team = storeWorkspace('team', 'Team')
    join(ADA_ID, team.id, role)

    const response = await patchAs(ADA_ID, 'team', { name: '  New name  ' })

    const { workspace } = workspaceResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(workspace).toMatchObject({
      id: team.id,
      name: 'New name',
      slug: 'team',
      role,
    })
    expect(storedWorkspaces.get(team.id)?.name).toBe('New name')
  })

  test('changes the slug and answers 404 on the old one', async () => {
    const team = storeWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', { slug: 'new-team' })
    const oldSlug = await getAs(ADA_ID, `${WORKSPACES_PATH}/team`)
    const newSlug = await getAs(ADA_ID, `${WORKSPACES_PATH}/new-team`)

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe('new-team')
    expect(oldSlug.status).toBe(404)
    expect(newSlug.status).toBe(200)
  })

  test('changes the name and the slug together', async () => {
    const team = storeWorkspace('team', 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.ADMIN)

    const response = await patchAs(ADA_ID, 'team', { name: 'Crew', slug: 'crew' })

    expect(response.body.workspace).toMatchObject({ name: 'Crew', slug: 'crew' })
  })

  test('does not remember the workspace as the last opened one', async () => {
    const team = storeWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    await patchAs(ADA_ID, 'team', { name: 'Crew' })

    expect(fakePrisma.user.update).not.toHaveBeenCalled()
  })

  test.each(OTHER_ROLES)(
    'answers a %s with 403 FORBIDDEN and changes nothing',
    async (role) => {
      const team = storeWorkspace('team', 'Team')
      join(ADA_ID, team.id, role)

      const response = await patchAs(ADA_ID, 'team', {
        name: 'Hijacked',
        slug: 'hijacked',
      })

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
      expect(storedWorkspaces.get(team.id)).toMatchObject({
        name: 'Team',
        slug: 'team',
      })
      expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
    },
  )

  test('answers a user who is not a member with 404 and changes nothing', async () => {
    const team = storeWorkspace('team', 'Team')
    join(GRACE_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(STRANGER_ID, 'team', { name: 'Hijacked' })

    expect(response.status).toBe(404)
    expect(storedWorkspaces.get(team.id)?.name).toBe('Team')
    expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
  })

  test('answers 409 SLUG_TAKEN to the slug of another workspace and changes nothing', async () => {
    const team = storeWorkspace('team', 'Team')
    storeWorkspace('crew')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', { name: 'Renamed', slug: 'crew' })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(storedWorkspaces.get(team.id)).toMatchObject({
      name: 'Team',
      slug: 'team',
    })
  })

  test('accepts the current slug of the workspace', async () => {
    const team = storeWorkspace('team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', { slug: 'team' })

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe('team')
  })

  test('updates the workspace the guard found, never an id from the body', async () => {
    const team = storeWorkspace('team')
    const other = storeWorkspace('other')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    await patchAs(ADA_ID, 'team', { name: 'Crew', id: other.id, role: 'guest' })

    expect(fakePrisma.workspace.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: team.id }, data: { name: 'Crew' } }),
    )
    expect(storedWorkspaces.get(other.id)?.name).toBe('other')
  })

  test.each([
    ['an empty body', {}, undefined],
    ['an empty name', { name: '' }, { name: 'REQUIRED' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }, { name: 'TOO_LONG' }],
    ['a slug with an upper case letter', { slug: 'New-Team' }, { slug: 'INVALID' }],
    ['a slug of 2 characters', { slug: 'ab' }, { slug: 'TOO_SHORT' }],
    ['a slug of 49 characters', { slug: 'a'.repeat(49) }, { slug: 'TOO_LONG' }],
  ])('answers 400 for %s', async (_label, body, details) => {
    const team = storeWorkspace('team', 'Team')
    join(ADA_ID, team.id, WORKSPACE_ROLE.OWNER)

    const response = await patchAs(ADA_ID, 'team', body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(fakePrisma.workspace.update).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await request(server)
      .patch(`${WORKSPACES_PATH}/team`)
      .send({ name: 'X' })

    expect(response.status).toBe(401)
  })
})
