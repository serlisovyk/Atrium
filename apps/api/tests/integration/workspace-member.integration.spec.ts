import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  authResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

const REGISTER_PATH = '/api/v1/auth/register'

const WORKSPACES_PATH = '/api/v1/workspaces'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@workspace-member-integration.test'

interface Session {
  id: string
  token: string
}

const throttlerStorage = new ThrottlerStorageService()

let app: INestApplication
let prisma: PrismaService
let server: App

function uniqueSuffix() {
  return crypto.randomUUID().slice(0, 8)
}

async function registerUser(): Promise<Session> {
  const response = await request(server)
    .post(REGISTER_PATH)
    .send({
      email: `${crypto.randomUUID()}${EMAIL_DOMAIN}`,
      name: 'Ada Lovelace',
      password: PASSWORD,
    })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { id: user.id, token: accessToken }
}

async function createWorkspace({ token }: Session, name: string) {
  const slug = `${name.toLowerCase()}-${uniqueSuffix()}`

  const response = await request(server)
    .post(WORKSPACES_PATH)
    .set('Authorization', `Bearer ${token}`)
    .send({ name, slug })

  return { id: response.body.workspace.id as string, slug }
}

function join(session: Session, workspaceId: string, role: WorkspaceRole) {
  return prisma.membership.create({
    data: {
      userId: session.id,
      workspaceId,
      role,
    },
  })
}

function getAs({ token }: Session, slug: string) {
  return request(server)
    .get(`${WORKSPACES_PATH}/${slug}`)
    .set('Authorization', `Bearer ${token}`)
}

function patchAs({ token }: Session, slug: string, body: object) {
  return request(server)
    .patch(`${WORKSPACES_PATH}/${slug}`)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function listAs({ token }: Session) {
  return request(server).get(WORKSPACES_PATH).set('Authorization', `Bearer ${token}`)
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ThrottlerStorage)
    .useValue(throttlerStorage)
    .compile()

  app = moduleRef.createNestApplication()
  app.useLogger(false)
  setupApp(app)
  await app.init()

  prisma = app.get(PrismaService)
  server = app.getHttpServer()
})

beforeEach(() => {
  throttlerStorage.onApplicationShutdown()
})

afterAll(async () => {
  const memberships = await prisma.membership.findMany({
    where: { user: { email: { endsWith: EMAIL_DOMAIN } } },
    select: { workspaceId: true },
  })

  await prisma.workspace.deleteMany({
    where: { id: { in: memberships.map(({ workspaceId }) => workspaceId) } },
  })
  await prisma.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
  await app.close()
})

describe('workspace isolation on PostgreSQL', () => {
  test('answers a second user 404 to the workspace of the first, as to a missing one', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    const foreign = await getAs(grace, team.slug)
    const missing = await getAs(grace, `missing-${uniqueSuffix()}`)

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
    expect(foreign.text).not.toContain(team.id)
  })

  test('lets a second user neither rename nor re-slug the workspace of the first', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    const response = await patchAs(grace, team.slug, {
      name: 'Hijacked',
      slug: `hijacked-${uniqueSuffix()}`,
    })

    const stored = await prisma.workspace.findUnique({ where: { id: team.id } })

    expect(response.status).toBe(404)
    expect(stored).toMatchObject({ name: 'Team', slug: team.slug })
  })

  test('does not remember a foreign workspace as the last opened one', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    await getAs(grace, team.slug)

    const user = await prisma.user.findUnique({ where: { id: grace.id } })

    expect(user?.lastWorkspaceId).toBeNull()
  })

  test('keeps answering 404 to a user who stopped being a member', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    await join(grace, team.id, WORKSPACE_ROLE.MEMBER)
    const before = await getAs(grace, team.slug)

    await prisma.membership.deleteMany({
      where: { userId: grace.id, workspaceId: team.id },
    })
    const after = await getAs(grace, team.slug)

    expect(before.status).toBe(200)
    expect(after.status).toBe(404)
  })
})

describe('GET /api/v1/workspaces/:slug on PostgreSQL', () => {
  test('answers the workspace with the role of the membership', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    await join(grace, team.id, WORKSPACE_ROLE.GUEST)

    const owner = await getAs(ada, team.slug)
    const guest = await getAs(grace, team.slug)

    expect(owner.body.workspace).toMatchObject({ id: team.id, role: 'owner' })
    expect(guest.body.workspace).toMatchObject({ id: team.id, role: 'guest' })
  })

  test('stores the opened workspace on the account and lists it as the last one', async () => {
    const ada = await registerUser()
    const first = await createWorkspace(ada, 'First')
    const second = await createWorkspace(ada, 'Second')
    const untouched = await listAs(ada)

    await getAs(ada, first.slug)
    await getAs(ada, second.slug)
    const user = await prisma.user.findUnique({ where: { id: ada.id } })
    const listed = await listAs(ada)

    expect(untouched.body.lastWorkspaceSlug).toBeNull()
    expect(user?.lastWorkspaceId).toBe(second.id)
    expect(listed.body.lastWorkspaceSlug).toBe(second.slug)
  })

  test('answers no last workspace after the caller left it', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    await join(grace, team.id, WORKSPACE_ROLE.MEMBER)
    await getAs(grace, team.slug)

    await prisma.membership.deleteMany({
      where: { userId: grace.id, workspaceId: team.id },
    })
    const listed = await listAs(grace)

    expect(listed.body).toEqual({ workspaces: [], lastWorkspaceSlug: null })
  })

  test('clears the last opened workspace when it is deleted and keeps the user', async () => {
    const ada = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    await getAs(ada, team.slug)

    await prisma.workspace.delete({ where: { id: team.id } })

    const user = await prisma.user.findUnique({ where: { id: ada.id } })
    const listed = await listAs(ada)

    expect(user).not.toBeNull()
    expect(user?.lastWorkspaceId).toBeNull()
    expect(listed.status).toBe(200)
    expect(listed.body.lastWorkspaceSlug).toBeNull()
  })
})

describe('PATCH /api/v1/workspaces/:slug on PostgreSQL', () => {
  test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN])(
    'lets a %s rename the workspace and change its slug',
    async (role) => {
      const ada = await registerUser()
      const grace = await registerUser()
      const team = await createWorkspace(ada, 'Team')
      await join(grace, team.id, role)
      const slug = `renamed-${uniqueSuffix()}`

      const response = await patchAs(grace, team.slug, { name: 'Crew', slug })

      const stored = await prisma.workspace.findUnique({ where: { id: team.id } })
      const oldSlug = await getAs(ada, team.slug)
      const newSlug = await getAs(ada, slug)

      expect(response.status).toBe(200)
      expect(response.body.workspace).toMatchObject({ name: 'Crew', slug, role })
      expect(stored).toMatchObject({ name: 'Crew', slug })
      expect(oldSlug.status).toBe(404)
      expect(newSlug.status).toBe(200)
    },
  )

  test.each([WORKSPACE_ROLE.MEMBER, WORKSPACE_ROLE.GUEST])(
    'answers a %s 403 FORBIDDEN and changes nothing',
    async (role) => {
      const ada = await registerUser()
      const grace = await registerUser()
      const team = await createWorkspace(ada, 'Team')
      await join(grace, team.id, role)

      const response = await patchAs(grace, team.slug, { name: 'Hijacked' })

      const stored = await prisma.workspace.findUnique({ where: { id: team.id } })

      expect(response.status).toBe(403)
      expect(response.body.error.code).toBe('FORBIDDEN')
      expect(stored?.name).toBe('Team')
    },
  )

  test('answers 409 SLUG_TAKEN to the slug of another workspace and changes nothing', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    const other = await createWorkspace(grace, 'Other')

    const response = await patchAs(ada, team.slug, {
      name: 'Renamed',
      slug: other.slug,
    })

    const stored = await prisma.workspace.findUnique({ where: { id: team.id } })

    expect(response.status).toBe(409)
    expect(response.body.error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(stored).toMatchObject({ name: 'Team', slug: team.slug })
  })

  test('accepts the current slug of the workspace', async () => {
    const ada = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    const response = await patchAs(ada, team.slug, { slug: team.slug })

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe(team.slug)
  })

  test('gives one 200 and one 409 to two workspaces that take the same slug', async () => {
    const ada = await registerUser()
    const first = await createWorkspace(ada, 'First')
    const second = await createWorkspace(ada, 'Second')
    const slug = `race-${uniqueSuffix()}`

    const responses = await Promise.all([
      patchAs(ada, first.slug, { slug }),
      patchAs(ada, second.slug, { slug }),
    ])

    const count = await prisma.workspace.count({ where: { slug } })

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409])
    expect(count).toBe(1)
  })
})
