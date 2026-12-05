import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { authResponseSchema, workspaceResponseSchema } from '@atrium/shared'
import { AppModule } from '@app/module'
import { PrismaService } from '@common/prisma'
import { setupApp } from '@shared/setup'

const REGISTER_PATH = '/api/v1/auth/register'

const WORKSPACES_PATH = '/api/v1/workspaces'

const PASSWORD = 'correct horse battery'

const EMAIL_DOMAIN = '@workspaces-integration.test'

const CONCURRENT_REQUESTS = 4

const UKRAINIAN_NAME = 'Мій простір'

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

function createAs({ token }: Session, body: object) {
  return request(server)
    .post(WORKSPACES_PATH)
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

describe('POST /api/v1/workspaces on PostgreSQL', () => {
  test('stores the workspace and one owner membership of the caller', async () => {
    const ada = await registerUser()
    const name = `${UKRAINIAN_NAME} ${uniqueSuffix()}`

    const response = await createAs(ada, { name })

    const { workspace } = workspaceResponseSchema.parse(response.body)
    const stored = await prisma.workspace.findUnique({
      where: { id: workspace.id },
      include: { memberships: true },
    })

    expect(response.status).toBe(201)
    expect(workspace.slug).toMatch(/^mii-prostir-[0-9a-f]{8}$/)
    expect(stored?.name).toBe(name)
    expect(stored?.slug).toBe(workspace.slug)
    expect(stored?.memberships).toHaveLength(1)
    expect(stored?.memberships[0]).toMatchObject({
      userId: ada.id,
      role: 'owner',
    })
  })

  test('appends -2 and -3 to the built slug of a repeated name', async () => {
    const ada = await registerUser()
    const name = `${UKRAINIAN_NAME} ${uniqueSuffix()}`

    const first = await createAs(ada, { name })
    const second = await createAs(ada, { name })
    const third = await createAs(ada, { name })

    expect(second.body.workspace.slug).toBe(`${first.body.workspace.slug}-2`)
    expect(third.body.workspace.slug).toBe(`${first.body.workspace.slug}-3`)
  })

  test('answers 409 SLUG_TAKEN to a slug that another user holds', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const slug = `team-${uniqueSuffix()}`
    await createAs(grace, { name: 'Team', slug })

    const response = await createAs(ada, { name: 'Other', slug })

    const count = await prisma.workspace.count({ where: { slug } })

    expect(response.status).toBe(409)
    expect(response.body.error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(count).toBe(1)
  })

  test('answers one 201 and 409 for the rest of concurrent requests with one slug', async () => {
    const ada = await registerUser()
    const slug = `race-${uniqueSuffix()}`

    const responses = await Promise.all(
      Array.from({ length: CONCURRENT_REQUESTS }, () =>
        createAs(ada, { name: 'Race', slug }),
      ),
    )

    const statuses = responses.map(({ status }) => status).sort()
    const workspaceCount = await prisma.workspace.count({ where: { slug } })
    const membershipCount = await prisma.membership.count({
      where: { workspace: { slug } },
    })

    expect(statuses).toEqual([
      201,
      ...Array<number>(CONCURRENT_REQUESTS - 1).fill(409),
    ])
    expect(workspaceCount).toBe(1)
    expect(membershipCount).toBe(1)
  })

  test('gives concurrent requests with one name different built slugs', async () => {
    const ada = await registerUser()
    const name = `Parallel ${uniqueSuffix()}`

    const responses = await Promise.all(
      Array.from({ length: CONCURRENT_REQUESTS }, () => createAs(ada, { name })),
    )

    const slugs = responses.map(
      ({ body }) => workspaceResponseSchema.parse(body).workspace.slug,
    )

    expect(responses.map(({ status }) => status)).toEqual(
      Array<number>(CONCURRENT_REQUESTS).fill(201),
    )
    expect(new Set(slugs).size).toBe(CONCURRENT_REQUESTS)
  })

  test('keeps a workspace whole: no membership means no workspace', async () => {
    const ada = await registerUser()
    const slug = `whole-${uniqueSuffix()}`

    await createAs(ada, { name: 'Whole', slug })

    const orphans = await prisma.workspace.count({
      where: { slug, memberships: { none: {} } },
    })

    expect(orphans).toBe(0)
  })
})

describe('memberships on PostgreSQL', () => {
  test('allows one membership per user and workspace', async () => {
    const ada = await registerUser()
    const { body } = await createAs(ada, {
      name: 'Once',
      slug: `once-${uniqueSuffix()}`,
    })

    const duplicate = prisma.membership.create({
      data: { userId: ada.id, workspaceId: body.workspace.id, role: 'member' },
    })

    await expect(duplicate).rejects.toThrow(/unique/i)
  })

  test('deleting a user deletes the memberships and keeps the workspace', async () => {
    const ada = await registerUser()
    const { body } = await createAs(ada, {
      name: 'Kept',
      slug: `kept-${uniqueSuffix()}`,
    })

    await prisma.user.delete({ where: { id: ada.id } })

    const memberships = await prisma.membership.count({
      where: { workspaceId: body.workspace.id },
    })
    const workspaces = await prisma.workspace.count({
      where: { id: body.workspace.id },
    })

    expect(memberships).toBe(0)
    expect(workspaces).toBe(1)
  })

  test('deleting a workspace deletes its memberships', async () => {
    const ada = await registerUser()
    const { body } = await createAs(ada, {
      name: 'Gone',
      slug: `gone-${uniqueSuffix()}`,
    })

    await prisma.workspace.delete({ where: { id: body.workspace.id } })

    const memberships = await prisma.membership.count({
      where: { userId: ada.id },
    })

    expect(memberships).toBe(0)
  })
})

describe('GET /api/v1/workspaces on PostgreSQL', () => {
  test('lists only the workspaces of the caller, with the caller role', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const adaName = `Ada ${uniqueSuffix()}`
    const graceName = `Grace ${uniqueSuffix()}`
    await createAs(ada, { name: adaName })
    await createAs(grace, { name: graceName })

    const adaList = await listAs(ada)
    const graceList = await listAs(grace)

    expect(adaList.status).toBe(200)
    expect(adaList.body.workspaces).toHaveLength(1)
    expect(adaList.body.workspaces[0]).toMatchObject({
      name: adaName,
      role: 'owner',
    })
    expect(graceList.body.workspaces).toHaveLength(1)
    expect(graceList.body.workspaces[0].name).toBe(graceName)
  })

  test('lists a workspace the caller joined with the role of the membership', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const { body } = await createAs(grace, {
      name: 'Shared',
      slug: `shared-${uniqueSuffix()}`,
    })
    await prisma.membership.create({
      data: { userId: ada.id, workspaceId: body.workspace.id, role: 'guest' },
    })

    const response = await listAs(ada)

    expect(response.body.workspaces).toHaveLength(1)
    expect(response.body.workspaces[0]).toMatchObject({
      id: body.workspace.id,
      role: 'guest',
    })
  })

  test('lists the oldest workspace first', async () => {
    const ada = await registerUser()
    const first = await createAs(ada, { name: 'First', slug: `a-${uniqueSuffix()}` })
    const second = await createAs(ada, {
      name: 'Second',
      slug: `b-${uniqueSuffix()}`,
    })

    const response = await listAs(ada)

    expect(response.body.workspaces.map(({ id }: { id: string }) => id)).toEqual([
      first.body.workspace.id,
      second.body.workspace.id,
    ])
  })

  test('answers an empty list for a user without workspaces', async () => {
    const ada = await registerUser()

    const response = await listAs(ada)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaces: [], lastWorkspaceSlug: null })
  })
})
