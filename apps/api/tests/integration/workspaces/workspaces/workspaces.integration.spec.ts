import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { workspaceResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'

const EMAIL_DOMAIN = '@workspaces-integration.test'

const CONCURRENT_REQUESTS = 4

const UKRAINIAN_NAME = 'Мій простір'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

function uniqueSuffix() {
  return crypto.randomUUID().slice(0, 8)
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

beforeEach(() => resetRedisRateLimits())

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('POST /api/v1/workspaces on PostgreSQL', () => {
  test('stores the workspace and one owner membership of the caller', async () => {
    const ada = await registerUser()
    const name = `${UKRAINIAN_NAME} ${uniqueSuffix()}`

    const response = await api.as(ada).post(API_ROUTES.workspaces, { name })

    const { workspace } = workspaceResponseSchema.parse(response.body)
    const storedWorkspace = await prisma.db.workspace.findUnique({
      where: { id: workspace.id },
      include: { memberships: true },
    })

    expect(response.status).toBe(201)
    expect(workspace.slug).toMatch(/^mii-prostir-[0-9a-f]{8}$/)
    expect(storedWorkspace?.name).toBe(name)
    expect(storedWorkspace?.slug).toBe(workspace.slug)
    expect(storedWorkspace?.memberships).toHaveLength(1)
    expect(storedWorkspace?.memberships[0]).toMatchObject({
      userId: ada.id,
      role: 'owner',
    })
  })

  test('appends -2 and -3 to the built slug of a repeated name', async () => {
    const ada = await registerUser()
    const name = `${UKRAINIAN_NAME} ${uniqueSuffix()}`

    const first = await api.as(ada).post(API_ROUTES.workspaces, { name })
    const second = await api.as(ada).post(API_ROUTES.workspaces, { name })
    const third = await api.as(ada).post(API_ROUTES.workspaces, { name })

    expect(second.body.workspace.slug).toBe(`${first.body.workspace.slug}-2`)
    expect(third.body.workspace.slug).toBe(`${first.body.workspace.slug}-3`)
  })

  test('answers 409 SLUG_TAKEN to a slug that another user holds', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const slug = `team-${uniqueSuffix()}`
    await api.as(grace).post(API_ROUTES.workspaces, { name: 'Team', slug })

    const response = await api
      .as(ada)
      .post(API_ROUTES.workspaces, { name: 'Other', slug })

    const count = await prisma.db.workspace.count({ where: { slug } })

    expect(response.status).toBe(409)
    expect(response.body.error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(count).toBe(1)
  })

  test('answers one 201 and 409 for the rest of concurrent requests with one slug', async () => {
    const ada = await registerUser()
    const slug = `race-${uniqueSuffix()}`

    const responses = await Promise.all(
      Array.from({ length: CONCURRENT_REQUESTS }, () =>
        api.as(ada).post(API_ROUTES.workspaces, { name: 'Race', slug }),
      ),
    )

    const statuses = responses.map(({ status }) => status).sort()
    const workspaceCount = await prisma.db.workspace.count({ where: { slug } })
    const membershipCount = await prisma.db.membership.count({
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
      Array.from({ length: CONCURRENT_REQUESTS }, () =>
        api.as(ada).post(API_ROUTES.workspaces, { name }),
      ),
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

    await api.as(ada).post(API_ROUTES.workspaces, { name: 'Whole', slug })

    const orphans = await prisma.db.workspace.count({
      where: { slug, memberships: { none: {} } },
    })

    expect(orphans).toBe(0)
  })
})

describe('memberships on PostgreSQL', () => {
  test('allows one membership per user and workspace', async () => {
    const ada = await registerUser()
    const { body } = await api.as(ada).post(API_ROUTES.workspaces, {
      name: 'Once',
      slug: `once-${uniqueSuffix()}`,
    })

    const duplicate = prisma.db.membership.create({
      data: { userId: ada.id, workspaceId: body.workspace.id, role: 'member' },
    })

    await expect(duplicate).rejects.toThrow(/unique/i)
  })

  test('deleting a user deletes the memberships and keeps the workspace', async () => {
    const ada = await registerUser()
    const { body } = await api.as(ada).post(API_ROUTES.workspaces, {
      name: 'Kept',
      slug: `kept-${uniqueSuffix()}`,
    })

    await prisma.db.user.delete({ where: { id: ada.id } })

    const memberships = await prisma.db.membership.count({
      where: { workspaceId: body.workspace.id },
    })
    const workspaces = await prisma.db.workspace.count({
      where: { id: body.workspace.id },
    })

    expect(memberships).toBe(0)
    expect(workspaces).toBe(1)
  })

  test('deleting a workspace deletes its memberships', async () => {
    const ada = await registerUser()
    const { body } = await api.as(ada).post(API_ROUTES.workspaces, {
      name: 'Gone',
      slug: `gone-${uniqueSuffix()}`,
    })

    await prisma.db.workspace.delete({ where: { id: body.workspace.id } })

    const memberships = await prisma.db.membership.count({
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
    await api.as(ada).post(API_ROUTES.workspaces, { name: adaName })
    await api.as(grace).post(API_ROUTES.workspaces, { name: graceName })

    const adaList = await api.as(ada).get(API_ROUTES.workspaces)
    const graceList = await api.as(grace).get(API_ROUTES.workspaces)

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
    const { body } = await api.as(grace).post(API_ROUTES.workspaces, {
      name: 'Shared',
      slug: `shared-${uniqueSuffix()}`,
    })
    await prisma.db.membership.create({
      data: { userId: ada.id, workspaceId: body.workspace.id, role: 'guest' },
    })

    const response = await api.as(ada).get(API_ROUTES.workspaces)

    expect(response.body.workspaces).toHaveLength(1)
    expect(response.body.workspaces[0]).toMatchObject({
      id: body.workspace.id,
      role: 'guest',
    })
  })

  test('lists the oldest workspace first', async () => {
    const ada = await registerUser()
    const first = await api
      .as(ada)
      .post(API_ROUTES.workspaces, { name: 'First', slug: `a-${uniqueSuffix()}` })
    const second = await api.as(ada).post(API_ROUTES.workspaces, {
      name: 'Second',
      slug: `b-${uniqueSuffix()}`,
    })

    const response = await api.as(ada).get(API_ROUTES.workspaces)

    expect(response.body.workspaces.map(({ id }: { id: string }) => id)).toEqual([
      first.body.workspace.id,
      second.body.workspace.id,
    ])
  })

  test('answers an empty list for a user without workspaces', async () => {
    const ada = await registerUser()

    const response = await api.as(ada).get(API_ROUTES.workspaces)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ workspaces: [], lastWorkspaceSlug: null })
  })
})
