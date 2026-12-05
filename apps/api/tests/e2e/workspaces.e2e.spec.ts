import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  errorResponseSchema,
  workspaceResponseSchema,
  workspacesResponseSchema,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { Prisma, PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'
import { toSlugCandidate } from '@modules/workspaces/workspaces.utils'

vi.hoisted(() => {
  vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
  vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
})

const WORKSPACES_PATH = '/api/v1/workspaces'

const ADA_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const GRACE_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

const UKRAINIAN_NAME = 'Мій простір'

const UKRAINIAN_SLUG = 'mii-prostir'

const MAX_SLUG_ATTEMPTS = 100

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

interface CreateArguments {
  data: {
    name: string
    slug: string
    memberships: { create: { userId: string; role: string } }
  }
}

const storedWorkspaces = new Map<string, StoredWorkspace>()

const storedMemberships: StoredMembership[] = []

const lastOpened = new Map<string, string>()

const fakePrisma = {
  workspace: {
    create: vi.fn(({ data }: CreateArguments) => {
      const isTaken = [...storedWorkspaces.values()].some(
        ({ slug }) => slug === data.slug,
      )

      if (isTaken) {
        return Promise.reject(
          new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
            code: 'P2002',
            clientVersion: 'test',
          }),
        )
      }

      const workspace = {
        id: crypto.randomUUID(),
        name: data.name,
        slug: data.slug,
        createdAt: new Date(),
      }

      storedWorkspaces.set(workspace.id, workspace)
      storedMemberships.push({
        workspaceId: workspace.id,
        ...data.memberships.create,
      })

      return Promise.resolve(workspace)
    }),
  },
  user: {
    findUnique: vi.fn(({ where }: { where: { id: string } }) =>
      Promise.resolve({ lastWorkspaceId: lastOpened.get(where.id) ?? null }),
    ),
  },
  membership: {
    findMany: vi.fn(({ where }: { where: { userId: string } }) => {
      const rows = storedMemberships
        .filter(({ userId }) => userId === where.userId)
        .map(({ role, workspaceId }) => ({
          role,
          workspace: storedWorkspaces.get(workspaceId),
        }))

      return Promise.resolve(rows)
    }),
  },
}

let app: INestApplication
let jwtService: JwtService
let server: App

async function tokenOf(userId: string) {
  return `Bearer ${await jwtService.signAsync({ sub: userId, sid: randomUUID() })}`
}

async function createAs(userId: string, body: object) {
  return request(server)
    .post(WORKSPACES_PATH)
    .set('Authorization', await tokenOf(userId))
    .send(body)
}

async function listAs(userId: string) {
  return request(server)
    .get(WORKSPACES_PATH)
    .set('Authorization', await tokenOf(userId))
}

function storeWorkspace(slug: string) {
  const workspace = {
    id: crypto.randomUUID(),
    name: slug,
    slug,
    createdAt: new Date(),
  }

  storedWorkspaces.set(workspace.id, workspace)

  return workspace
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
  storedWorkspaces.clear()
  storedMemberships.length = 0
  lastOpened.clear()
  fakePrisma.workspace.create.mockClear()
  fakePrisma.membership.findMany.mockClear()
})

describe('workspaces without a valid token', () => {
  test.each([
    ['POST', () => request(server).post(WORKSPACES_PATH).send({ name: 'Team' })],
    ['GET', () => request(server).get(WORKSPACES_PATH)],
  ])('answers 401 to %s without a token', async (_method, call) => {
    const response = await call()

    expect(response.status).toBe(401)
    expect(errorResponseSchema.parse(response.body).error.code).toBe('UNAUTHORIZED')
    expect(storedWorkspaces.size).toBe(0)
  })

  test('answers 401 to a token that is not ours', async () => {
    const response = await request(server)
      .get(WORKSPACES_PATH)
      .set('Authorization', 'Bearer garbage')

    expect(response.status).toBe(401)
  })
})

describe('POST /api/v1/workspaces', () => {
  test('creates the workspace with a Latin slug and makes the caller its owner', async () => {
    const response = await createAs(ADA_ID, { name: UKRAINIAN_NAME })

    const { workspace } = workspaceResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(workspace).toMatchObject({
      name: UKRAINIAN_NAME,
      slug: UKRAINIAN_SLUG,
      role: 'owner',
    })
    expect(storedMemberships).toEqual([
      { userId: ADA_ID, workspaceId: workspace.id, role: 'owner' },
    ])
  })

  test('creates the workspace and the membership in one statement', async () => {
    await createAs(ADA_ID, { name: 'Team' })

    expect(fakePrisma.workspace.create).toHaveBeenCalledOnce()
  })

  test('trims the name', async () => {
    const response = await createAs(ADA_ID, { name: '  Team  ' })

    expect(response.body.workspace.name).toBe('Team')
  })

  test('uses the slug the client sent', async () => {
    const response = await createAs(ADA_ID, { name: 'Team', slug: 'our-team' })

    expect(response.status).toBe(201)
    expect(response.body.workspace.slug).toBe('our-team')
  })

  test('ignores an id and a role from the client', async () => {
    const response = await createAs(ADA_ID, {
      name: 'Team',
      id: GRACE_ID,
      role: 'admin',
    })

    expect(response.body.workspace.id).not.toBe(GRACE_ID)
    expect(response.body.workspace.role).toBe('owner')
    expect(storedMemberships[0]?.role).toBe('owner')
  })

  test('appends -2 and -3 to a slug built from a name that repeats', async () => {
    const first = await createAs(ADA_ID, { name: UKRAINIAN_NAME })
    const second = await createAs(ADA_ID, { name: UKRAINIAN_NAME })
    const third = await createAs(ADA_ID, { name: UKRAINIAN_NAME })

    expect(first.body.workspace.slug).toBe(UKRAINIAN_SLUG)
    expect(second.status).toBe(201)
    expect(second.body.workspace.slug).toBe(`${UKRAINIAN_SLUG}-2`)
    expect(third.body.workspace.slug).toBe(`${UKRAINIAN_SLUG}-3`)
  })

  test('appends a suffix when another user holds the slug', async () => {
    await createAs(GRACE_ID, { name: UKRAINIAN_NAME })

    const response = await createAs(ADA_ID, { name: UKRAINIAN_NAME })

    expect(response.status).toBe(201)
    expect(response.body.workspace.slug).toBe(`${UKRAINIAN_SLUG}-2`)
  })

  test('falls back to "workspace" for a name without letters and numbers', async () => {
    const first = await createAs(ADA_ID, { name: '!!!' })
    const second = await createAs(ADA_ID, { name: '😀' })

    expect(first.body.workspace.slug).toBe('workspace')
    expect(second.body.workspace.slug).toBe('workspace-2')
  })

  test('answers 409 SLUG_TAKEN for a slug the client sent that is taken', async () => {
    await createAs(GRACE_ID, { name: 'Team', slug: 'our-team' })

    const response = await createAs(ADA_ID, { name: 'Other', slug: 'our-team' })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(storedWorkspaces.size).toBe(1)
    expect(storedMemberships).toHaveLength(1)
  })

  test('answers 409 for a slug the client sent that equals a built one', async () => {
    await createAs(GRACE_ID, { name: UKRAINIAN_NAME })

    const response = await createAs(ADA_ID, {
      name: 'Other',
      slug: UKRAINIAN_SLUG,
    })

    expect(response.status).toBe(409)
  })

  test('answers 409 when every suffix of a built slug is taken', async () => {
    for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt += 1) {
      storeWorkspace(toSlugCandidate('team', attempt))
    }

    const response = await createAs(ADA_ID, { name: 'Team' })

    expect(response.status).toBe(409)
    expect(response.body.error.details).toEqual({ slug: 'SLUG_TAKEN' })
  })

  test.each([
    ['no name', {}, { name: 'REQUIRED' }],
    ['an empty name', { name: '' }, { name: 'REQUIRED' }],
    ['a name of only spaces', { name: '   ' }, { name: 'REQUIRED' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }, { name: 'TOO_LONG' }],
    ['a name that is not text', { name: 7 }, { name: 'REQUIRED' }],
    [
      'a slug with an upper case letter',
      { name: 'Team', slug: 'Our-Team' },
      { slug: 'INVALID' },
    ],
    [
      'a slug with a leading hyphen',
      { name: 'Team', slug: '-team' },
      { slug: 'INVALID' },
    ],
    [
      'a slug with a Cyrillic letter',
      { name: 'Team', slug: 'мій-простір' },
      { slug: 'INVALID' },
    ],
    ['a slug of 2 characters', { name: 'Team', slug: 'ab' }, { slug: 'TOO_SHORT' }],
    [
      'a slug of 49 characters',
      { name: 'Team', slug: 'a'.repeat(49) },
      { slug: 'TOO_LONG' },
    ],
  ])('answers 400 for %s', async (_label, body, details) => {
    const response = await createAs(ADA_ID, body)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toEqual(details)
    expect(storedWorkspaces.size).toBe(0)
  })

  test('answers 400 for a body that is not JSON', async () => {
    const response = await request(server)
      .post(WORKSPACES_PATH)
      .set('Authorization', await tokenOf(ADA_ID))
      .set('Content-Type', 'application/json')
      .send('{"name":')

    expect(response.status).toBe(400)
  })
})

describe('GET /api/v1/workspaces', () => {
  test('answers an empty list for a user without workspaces', async () => {
    const response = await listAs(ADA_ID)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaces: [], lastWorkspaceSlug: null })
  })

  test('answers the slug of the last opened workspace of the caller', async () => {
    await createAs(ADA_ID, { name: 'First' })
    const { workspace } = (await createAs(ADA_ID, { name: 'Second' })).body
    lastOpened.set(ADA_ID, workspace.id)

    const response = await listAs(ADA_ID)

    expect(response.body.lastWorkspaceSlug).toBe('second')
  })

  test('answers null when the caller is no longer a member of the last opened one', async () => {
    const { workspace } = (await createAs(GRACE_ID, { name: 'Grace team' })).body
    lastOpened.set(ADA_ID, workspace.id)

    const response = await listAs(ADA_ID)

    expect(response.body.lastWorkspaceSlug).toBeNull()
    expect(response.text).not.toContain('grace-team')
  })

  test('lists the workspaces of the caller with the role of the caller', async () => {
    await createAs(ADA_ID, { name: 'First' })
    await createAs(ADA_ID, { name: 'Second' })

    const response = await listAs(ADA_ID)

    const { workspaces } = workspacesResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(workspaces.map(({ slug, role }) => [slug, role])).toEqual([
      ['first', 'owner'],
      ['second', 'owner'],
    ])
  })

  test('lists a workspace the caller joined with the role the caller has there', async () => {
    const { workspace } = (await createAs(GRACE_ID, { name: 'Grace team' })).body
    storedMemberships.push({
      userId: ADA_ID,
      workspaceId: workspace.id,
      role: 'guest',
    })

    const ada = await listAs(ADA_ID)
    const grace = await listAs(GRACE_ID)

    expect(ada.body.workspaces).toHaveLength(1)
    expect(ada.body.workspaces[0]).toMatchObject({ id: workspace.id, role: 'guest' })
    expect(grace.body.workspaces[0]).toMatchObject({
      id: workspace.id,
      role: 'owner',
    })
  })

  test('does not list the workspaces of another user', async () => {
    await createAs(GRACE_ID, { name: 'Grace team' })
    await createAs(ADA_ID, { name: 'Ada team' })

    const response = await listAs(ADA_ID)

    expect(response.body.workspaces).toHaveLength(1)
    expect(response.body.workspaces[0].slug).toBe('ada-team')
    expect(response.text).not.toContain('Grace team')
    expect(response.text).not.toContain(GRACE_ID)
  })

  test('filters the query by the user of the token', async () => {
    await listAs(ADA_ID)

    expect(fakePrisma.membership.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: ADA_ID } }),
    )
  })

  test('answers only the public fields of a workspace', async () => {
    await createAs(ADA_ID, { name: 'Team' })

    const response = await listAs(ADA_ID)

    expect(Object.keys(response.body.workspaces[0]).sort()).toEqual([
      'createdAt',
      'id',
      'name',
      'role',
      'slug',
    ])
  })
})
