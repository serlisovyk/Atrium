import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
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
import type { Session } from '@tests/support/integration/types'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@projects-integration.test'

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

describe('creating a project on PostgreSQL', () => {
  test('stores the project in the workspace and writes the audit event with it', async () => {
    const team = await createTeam()

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).projects, {
        ...WEBSITE,
        description: 'The public site',
      })

    const { project } = projectResponseSchema.parse(response.body)

    const storedProject = await prisma.db.project.findUnique({
      where: { id: project.id },
    })

    const events = await prisma.db.auditEvent.findMany({
      where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_CREATED },
    })

    expect(response.status).toBe(201)
    expect(storedProject).toMatchObject({
      workspaceId: team.id,
      name: 'Website',
      key: PROJECT_KEY,
      description: 'The public site',
      archivedAt: null,
    })
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      actorId: team.owner.id,
      targetId: null,
      details: { projectId: project.id, name: 'Website', key: PROJECT_KEY },
    })
  })

  test('answers 409 KEY_TAKEN for a repeated key and keeps one project and one event', async () => {
    const team = await createTeam()

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).projects, {
        name: 'Another site',
        key: PROJECT_KEY,
      })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ key: 'KEY_TAKEN' })
    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      1,
    )
    expect(
      await prisma.db.auditEvent.count({
        where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_CREATED },
      }),
    ).toBe(1)
  })

  test('lets two workspaces use the same key', async () => {
    const first = await createTeam()
    const second = await createTeam()

    const firstResponse = await api
      .as(first.owner)
      .post(API_ROUTES.workspace(first.slug).projects, WEBSITE)
    const secondResponse = await api
      .as(second.owner)
      .post(API_ROUTES.workspace(second.slug).projects, WEBSITE)

    expect(firstResponse.status).toBe(201)
    expect(secondResponse.status).toBe(201)
  })

  test('answers 403 to a member and a guest and 404 to a stranger, and stores nothing', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)
    const stranger = await registerUser()

    const statuses = await Promise.all(
      [member, guest, stranger].map(
        async (session) =>
          (
            await api
              .as(session)
              .post(API_ROUTES.workspace(team.slug).projects, WEBSITE)
          ).status,
      ),
    )

    expect(statuses).toEqual([403, 403, 404])
    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      0,
    )
  })

  test('deletes the projects with their workspace', async () => {
    const team = await createTeam()

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    await prisma.db.workspace.delete({ where: { id: team.id } })

    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      0,
    )
  })
})

describe('reading projects on PostgreSQL', () => {
  test('lists a created project and opens it by its key for the owner and a member', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const [ownerList, memberList, opened] = await Promise.all([
      api.as(team.owner).get(API_ROUTES.workspace(team.slug).projects),
      api.as(member).get(API_ROUTES.workspace(team.slug).projects),
      api.as(member).get(API_ROUTES.workspace(team.slug).project().root),
    ])

    expect(projectsResponseSchema.parse(ownerList.body).projects).toHaveLength(1)
    expect(projectsResponseSchema.parse(memberList.body).projects).toHaveLength(1)
    expect(opened.status).toBe(200)
    expect(projectResponseSchema.parse(opened.body).project.key).toBe(PROJECT_KEY)
  })

  test('lists archived projects too', async () => {
    const team = await createTeam()

    const createResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const { project } = projectResponseSchema.parse(createResponse.body)

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const response = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).projects)

    const [listed] = projectsResponseSchema.parse(response.body).projects

    expect(listed?.archivedAt).not.toBeNull()
  })

  test('shows a guest nothing and a stranger 404, the same as for a missing project', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)
    const stranger = await registerUser()

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)

    const guestList = await api
      .as(guest)
      .get(API_ROUTES.workspace(team.slug).projects)
    const guestOpen = await api
      .as(guest)
      .get(API_ROUTES.workspace(team.slug).project().root)
    const strangerList = await api
      .as(stranger)
      .get(API_ROUTES.workspace(team.slug).projects)
    const strangerOpen = await api
      .as(stranger)
      .get(API_ROUTES.workspace(team.slug).project().root)
    const missing = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project('NOPE').root)

    expect(guestList.body).toEqual({ projects: [] })
    expect(guestOpen.status).toBe(404)
    expect(strangerList.status).toBe(404)
    expect(strangerOpen.status).toBe(404)
    expect(missing.status).toBe(404)
    expect(errorCodeOf(strangerOpen)).toBe(errorCodeOf(missing))
  })

  test('keeps the projects of two workspaces apart', async () => {
    const first = await createTeam()
    const second = await createTeam()

    await api
      .as(first.owner)
      .post(API_ROUTES.workspace(first.slug).projects, WEBSITE)
    await api.as(second.owner).post(API_ROUTES.workspace(second.slug).projects, {
      name: 'Other',
      key: 'OTH',
    })

    const response = await api
      .as(first.owner)
      .get(API_ROUTES.workspace(first.slug).projects)
    const crossed = await api
      .as(first.owner)
      .get(API_ROUTES.workspace(first.slug).project('OTH').root)

    const keys = projectsResponseSchema
      .parse(response.body)
      .projects.map(({ key }) => key)

    expect(keys).toEqual([PROJECT_KEY])
    expect(crossed.status).toBe(404)
  })

  test('lists the projects oldest first', async () => {
    const team = await createTeam()

    for (const key of ['BBB', 'AAA', 'CCC']) {
      await api
        .as(team.owner)
        .post(API_ROUTES.workspace(team.slug).projects, { name: key, key })
    }

    const response = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).projects)

    const keys = projectsResponseSchema
      .parse(response.body)
      .projects.map(({ key }) => key)

    expect(keys).toEqual(['BBB', 'AAA', 'CCC'])
  })

  test('counts the tasks of each project without the trashed ones, workspace by workspace', async () => {
    const team = await createTeam()
    const other = await createTeam()

    function addTaskAs(session: Session, slug: string, key: string) {
      return api
        .as(session)
        .post(API_ROUTES.workspace(slug).project(key).tasks(), { title: 'A task' })
    }

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).projects, WEBSITE)
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).projects, { name: 'Empty', key: 'EMP' })
    await api
      .as(other.owner)
      .post(API_ROUTES.workspace(other.slug).projects, WEBSITE)

    await addTaskAs(team.owner, team.slug, PROJECT_KEY)
    await addTaskAs(team.owner, team.slug, PROJECT_KEY)
    await addTaskAs(team.owner, team.slug, PROJECT_KEY)
    await addTaskAs(other.owner, other.slug, PROJECT_KEY)

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().tasks(3))

    const response = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).projects)

    const counts = projectsResponseSchema
      .parse(response.body)
      .projects.map(({ key, taskCount }) => [key, taskCount])

    expect(counts).toEqual([
      [PROJECT_KEY, 2],
      ['EMP', 0],
    ])
  })
})
