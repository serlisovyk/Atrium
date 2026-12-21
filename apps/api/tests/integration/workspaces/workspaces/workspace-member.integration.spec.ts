import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Session } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@workspace-member-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createWorkspace, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

function uniqueSuffix() {
  return crypto.randomUUID().slice(0, 8)
}

function join(session: Session, workspaceId: string, role: WorkspaceRole) {
  return prisma.db.membership.create({
    data: {
      userId: session.id,
      workspaceId,
      role,
    },
  })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

beforeEach(() => resetRedisRateLimits())

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('workspace isolation on PostgreSQL', () => {
  test('answers a second user 404 to the workspace of the first, as to a missing one', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    const foreign = await api.as(grace).get(API_ROUTES.workspace(team.slug).root)
    const missing = await api
      .as(grace)
      .get(API_ROUTES.workspace(`missing-${uniqueSuffix()}`).root)

    expect(foreign.status).toBe(404)
    expect(foreign.body).toEqual(missing.body)
    expect(foreign.text).not.toContain(team.id)
  })

  test('lets a second user neither rename nor re-slug the workspace of the first', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    const response = await api
      .as(grace)
      .patch(API_ROUTES.workspace(team.slug).root, {
        name: 'Hijacked',
        slug: `hijacked-${uniqueSuffix()}`,
      })

    const storedWorkspace = await prisma.db.workspace.findUnique({
      where: { id: team.id },
    })

    expect(response.status).toBe(404)
    expect(storedWorkspace).toMatchObject({ name: 'Team', slug: team.slug })
  })

  test('does not remember a foreign workspace as the last opened one', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    await api.as(grace).get(API_ROUTES.workspace(team.slug).root)

    const user = await prisma.db.user.findUnique({ where: { id: grace.id } })

    expect(user?.lastWorkspaceId).toBeNull()
  })

  test('keeps answering 404 to a user who stopped being a member', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    await join(grace, team.id, WORKSPACE_ROLE.MEMBER)
    const before = await api.as(grace).get(API_ROUTES.workspace(team.slug).root)

    await prisma.db.membership.deleteMany({
      where: { userId: grace.id, workspaceId: team.id },
    })
    const after = await api.as(grace).get(API_ROUTES.workspace(team.slug).root)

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

    const owner = await api.as(ada).get(API_ROUTES.workspace(team.slug).root)
    const guest = await api.as(grace).get(API_ROUTES.workspace(team.slug).root)

    expect(owner.body.workspace).toMatchObject({ id: team.id, role: 'owner' })
    expect(guest.body.workspace).toMatchObject({ id: team.id, role: 'guest' })
  })

  test('stores the opened workspace on the account and lists it as the last one', async () => {
    const ada = await registerUser()
    const first = await createWorkspace(ada, 'First')
    const second = await createWorkspace(ada, 'Second')
    const untouched = await api.as(ada).get(API_ROUTES.workspaces)

    await api.as(ada).get(API_ROUTES.workspace(first.slug).root)
    await api.as(ada).get(API_ROUTES.workspace(second.slug).root)
    const user = await prisma.db.user.findUnique({ where: { id: ada.id } })
    const listed = await api.as(ada).get(API_ROUTES.workspaces)

    expect(untouched.body.lastWorkspaceSlug).toBeNull()
    expect(user?.lastWorkspaceId).toBe(second.id)
    expect(listed.body.lastWorkspaceSlug).toBe(second.slug)
  })

  test('answers no last workspace after the caller left it', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    await join(grace, team.id, WORKSPACE_ROLE.MEMBER)
    await api.as(grace).get(API_ROUTES.workspace(team.slug).root)

    await prisma.db.membership.deleteMany({
      where: { userId: grace.id, workspaceId: team.id },
    })
    const listed = await api.as(grace).get(API_ROUTES.workspaces)

    expect(listed.body).toEqual({ workspaces: [], lastWorkspaceSlug: null })
  })

  test('clears the last opened workspace when it is deleted and keeps the user', async () => {
    const ada = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    await api.as(ada).get(API_ROUTES.workspace(team.slug).root)

    await prisma.db.workspace.delete({ where: { id: team.id } })

    const user = await prisma.db.user.findUnique({ where: { id: ada.id } })
    const listed = await api.as(ada).get(API_ROUTES.workspaces)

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

      const response = await api
        .as(grace)
        .patch(API_ROUTES.workspace(team.slug).root, { name: 'Crew', slug })

      const storedWorkspace = await prisma.db.workspace.findUnique({
        where: { id: team.id },
      })
      const oldSlug = await api.as(ada).get(API_ROUTES.workspace(team.slug).root)
      const newSlug = await api.as(ada).get(API_ROUTES.workspace(slug).root)

      expect(response.status).toBe(200)
      expect(response.body.workspace).toMatchObject({ name: 'Crew', slug, role })
      expect(storedWorkspace).toMatchObject({ name: 'Crew', slug })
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

      const response = await api
        .as(grace)
        .patch(API_ROUTES.workspace(team.slug).root, { name: 'Hijacked' })

      const storedWorkspace = await prisma.db.workspace.findUnique({
        where: { id: team.id },
      })

      expect(response.status).toBe(403)
      expect(errorCodeOf(response)).toBe('FORBIDDEN')
      expect(storedWorkspace?.name).toBe('Team')
    },
  )

  test('answers 409 SLUG_TAKEN to the slug of another workspace and changes nothing', async () => {
    const ada = await registerUser()
    const grace = await registerUser()
    const team = await createWorkspace(ada, 'Team')
    const other = await createWorkspace(grace, 'Other')

    const response = await api.as(ada).patch(API_ROUTES.workspace(team.slug).root, {
      name: 'Renamed',
      slug: other.slug,
    })

    const storedWorkspace = await prisma.db.workspace.findUnique({
      where: { id: team.id },
    })

    expect(response.status).toBe(409)
    expect(response.body.error.details).toEqual({ slug: 'SLUG_TAKEN' })
    expect(storedWorkspace).toMatchObject({ name: 'Team', slug: team.slug })
  })

  test('accepts the current slug of the workspace', async () => {
    const ada = await registerUser()
    const team = await createWorkspace(ada, 'Team')

    const response = await api
      .as(ada)
      .patch(API_ROUTES.workspace(team.slug).root, { slug: team.slug })

    expect(response.status).toBe(200)
    expect(response.body.workspace.slug).toBe(team.slug)
  })

  test('gives one 200 and one 409 to two workspaces that take the same slug', async () => {
    const ada = await registerUser()
    const first = await createWorkspace(ada, 'First')
    const second = await createWorkspace(ada, 'Second')
    const slug = `race-${uniqueSuffix()}`

    const responses = await Promise.all([
      api.as(ada).patch(API_ROUTES.workspace(first.slug).root, { slug }),
      api.as(ada).patch(API_ROUTES.workspace(second.slug).root, { slug }),
    ])

    const count = await prisma.db.workspace.count({ where: { slug } })

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409])
    expect(count).toBe(1)
  })
})
