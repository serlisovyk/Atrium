import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  projectResponseSchema,
  projectsResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'

const { ADMIN, MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@projects-manage-integration.test'

const WEBSITE = { name: 'Website', key: PROJECT_KEY }

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('renaming, archiving and restoring a project on PostgreSQL', () => {
  test('lets an admin rename a project and writes the event with the old and new name', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const response = await api
      .as(admin)
      .patch(API_ROUTES.workspace(team.slug).project().root, {
        name: 'Web app',
      })

    const events = await prisma.db.auditEvent.findMany({
      where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_RENAMED },
    })

    expect(response.status).toBe(200)
    expect(projectResponseSchema.parse(response.body).project.name).toBe('Web app')
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      actorId: admin.id,
      details: { key: PROJECT_KEY, from: 'Website', to: 'Web app' },
    })
  })

  test('archives and restores a project, keeps it in the list and writes both events', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const archiveResponse = await api
      .as(admin)
      .post(API_ROUTES.workspace(team.slug).project().archive)

    const listed = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).projects)

    const storedProject = await prisma.db.project.findFirst({
      where: { workspaceId: team.id, key: PROJECT_KEY },
    })

    const restored = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().restore)

    const types = (
      await prisma.db.auditEvent.findMany({ where: { workspaceId: team.id } })
    ).map(({ type }) => type)

    expect(archiveResponse.status).toBe(200)
    expect(
      projectResponseSchema.parse(archiveResponse.body).project.archivedAt,
    ).not.toBeNull()
    expect(
      projectsResponseSchema.parse(listed.body).projects[0]?.archivedAt,
    ).not.toBeNull()
    expect(storedProject?.archivedAt).not.toBeNull()
    expect(restored.status).toBe(200)
    expect(projectResponseSchema.parse(restored.body).project.archivedAt).toBeNull()
    expect(types).toContain(AUDIT_EVENT_TYPE.PROJECT_ARCHIVED)
    expect(types).toContain(AUDIT_EVENT_TYPE.PROJECT_RESTORED)
  })

  test('answers 409 PROJECT_ARCHIVED to a rename of an archived project and keeps the name', async () => {
    const team = await createTeam()

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)
    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).project().archive)

    const response = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().root, {
        name: 'Renamed',
      })

    const storedProject = await prisma.db.project.findFirst({
      where: { workspaceId: team.id, key: PROJECT_KEY },
    })

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(storedProject?.name).toBe('Website')
  })

  test('answers 403 to a member and 404 to a stranger and to another workspace', async () => {
    const team = await createTeam()
    const other = await createTeam()
    const member = await addMember(team, MEMBER)
    const stranger = await registerUser()

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const body = { name: 'Hacked' }

    const statuses = await Promise.all([
      api.as(member).patch(API_ROUTES.workspace(team.slug).project().root, body),
      api.as(stranger).patch(API_ROUTES.workspace(team.slug).project().root, body),
      api
        .as(other.owner)
        .patch(API_ROUTES.workspace(team.slug).project().root, body),
      api.as(member).post(API_ROUTES.workspace(team.slug).project().archive),
      api.as(other.owner).post(API_ROUTES.workspace(team.slug).project().archive),
    ]).then((responses) => responses.map(({ status }) => status))

    const storedProject = await prisma.db.project.findFirst({
      where: { workspaceId: team.id, key: PROJECT_KEY },
    })

    expect(statuses).toEqual([403, 404, 404, 403, 404])
    expect(storedProject).toMatchObject({ name: 'Website', archivedAt: null })
  })
})

describe('deleting a project on PostgreSQL', () => {
  test('lets the owner delete an archived project, frees its key and keeps the events', async () => {
    const team = await createTeam()

    const createResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const { project } = projectResponseSchema.parse(createResponse.body)

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).project().archive)

    const response = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().root, {
        key: PROJECT_KEY,
      })

    const recreated = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const events = await prisma.db.auditEvent.findMany({
      where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_DELETED },
    })

    const createdEvents = await prisma.db.auditEvent.count({
      where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_CREATED },
    })

    expect(response.status).toBe(204)
    expect(
      await prisma.db.project.findUnique({ where: { id: project.id } }),
    ).toBeNull()
    expect(recreated.status).toBe(201)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      actorId: team.owner.id,
      details: { projectId: project.id, name: 'Website', key: PROJECT_KEY },
    })
    expect(createdEvents).toBe(2)
  })

  test('answers 403 to an admin, 400 to a wrong key and 404 to a stranger, and keeps the project', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const stranger = await registerUser()

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const path = API_ROUTES.workspace(team.slug).project().root

    const statuses = await Promise.all([
      api.as(admin).delete(path, { key: PROJECT_KEY }),
      api.as(team.owner).delete(path, { key: 'API' }),
      api.as(stranger).delete(path, { key: PROJECT_KEY }),
    ]).then((responses) => responses.map(({ status }) => status))

    expect(statuses).toEqual([403, 400, 404])
    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      1,
    )
  })

  test('does not delete the project of another workspace that has the same key', async () => {
    const first = await createTeam()
    const second = await createTeam()

    await api
      .as(first.owner)
      .post(API_ROUTES.workspace(first.slug).projects, WEBSITE)
    await api
      .as(second.owner)
      .post(API_ROUTES.workspace(second.slug).projects, WEBSITE)

    const response = await api
      .as(first.owner)
      .delete(API_ROUTES.workspace(first.slug).project().root, {
        key: PROJECT_KEY,
      })

    expect(response.status).toBe(204)
    expect(
      await prisma.db.project.count({ where: { workspaceId: second.id } }),
    ).toBe(1)
  })
})
