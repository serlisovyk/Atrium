import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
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
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@projects-integration.test'

const WEBSITE = { name: 'Website', key: PROJECT_KEY }

let app: INestApplication
let prisma: PrismaService
let server: App

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => server,
    () => prisma,
    EMAIL_DOMAIN,
  )

function projectsPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

function createAs({ token }: Session, team: Pick<Team, 'slug'>, body: object) {
  return request(server)
    .post(projectsPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function getAs({ token }: Session, path: string) {
  return request(server).get(path).set('Authorization', `Bearer ${token}`)
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('creating a project on PostgreSQL', () => {
  test('stores the project in the workspace and writes the audit event with it', async () => {
    const team = await createTeam()

    const response = await createAs(team.owner, team, {
      ...WEBSITE,
      description: 'The public site',
    })

    const { project } = projectResponseSchema.parse(response.body)

    const stored = await prisma.db.project.findUnique({ where: { id: project.id } })

    const events = await prisma.db.auditEvent.findMany({
      where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_CREATED },
    })

    expect(response.status).toBe(201)
    expect(stored).toMatchObject({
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

    await createAs(team.owner, team, WEBSITE)

    const response = await createAs(team.owner, team, {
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

    const firstResponse = await createAs(first.owner, first, WEBSITE)
    const secondResponse = await createAs(second.owner, second, WEBSITE)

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
        async (session) => (await createAs(session, team, WEBSITE)).status,
      ),
    )

    expect(statuses).toEqual([403, 403, 404])
    expect(await prisma.db.project.count({ where: { workspaceId: team.id } })).toBe(
      0,
    )
  })

  test('deletes the projects with their workspace', async () => {
    const team = await createTeam()

    await createAs(team.owner, team, WEBSITE)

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

    await createAs(team.owner, team, WEBSITE)

    const [ownerList, memberList, opened] = await Promise.all([
      getAs(team.owner, projectsPath(team)),
      getAs(member, projectsPath(team)),
      getAs(member, projectsPath(team, '/WEB')),
    ])

    expect(projectsResponseSchema.parse(ownerList.body).projects).toHaveLength(1)
    expect(projectsResponseSchema.parse(memberList.body).projects).toHaveLength(1)
    expect(opened.status).toBe(200)
    expect(projectResponseSchema.parse(opened.body).project.key).toBe(PROJECT_KEY)
  })

  test('lists archived projects too', async () => {
    const team = await createTeam()

    const created = await createAs(team.owner, team, WEBSITE)

    const { project } = projectResponseSchema.parse(created.body)

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const response = await getAs(team.owner, projectsPath(team))

    const [listed] = projectsResponseSchema.parse(response.body).projects

    expect(listed?.archivedAt).not.toBeNull()
  })

  test('shows a guest nothing and a stranger 404, the same as for a missing project', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)
    const stranger = await registerUser()

    await createAs(team.owner, team, WEBSITE)

    const guestList = await getAs(guest, projectsPath(team))
    const guestOpen = await getAs(guest, projectsPath(team, '/WEB'))
    const strangerList = await getAs(stranger, projectsPath(team))
    const strangerOpen = await getAs(stranger, projectsPath(team, '/WEB'))
    const missing = await getAs(team.owner, projectsPath(team, '/NOPE'))

    expect(guestList.body).toEqual({ projects: [] })
    expect(guestOpen.status).toBe(404)
    expect(strangerList.status).toBe(404)
    expect(strangerOpen.status).toBe(404)
    expect(missing.status).toBe(404)
    expect(errorResponseSchema.parse(strangerOpen.body).error.code).toBe(
      errorResponseSchema.parse(missing.body).error.code,
    )
  })

  test('keeps the projects of two workspaces apart', async () => {
    const first = await createTeam()
    const second = await createTeam()

    await createAs(first.owner, first, WEBSITE)
    await createAs(second.owner, second, { name: 'Other', key: 'OTH' })

    const response = await getAs(first.owner, projectsPath(first))
    const crossed = await getAs(first.owner, projectsPath(first, '/OTH'))

    const keys = projectsResponseSchema
      .parse(response.body)
      .projects.map(({ key }) => key)

    expect(keys).toEqual([PROJECT_KEY])
    expect(crossed.status).toBe(404)
  })

  test('lists the projects oldest first', async () => {
    const team = await createTeam()

    for (const key of ['BBB', 'AAA', 'CCC']) {
      await createAs(team.owner, team, { name: key, key })
    }

    const response = await getAs(team.owner, projectsPath(team))

    const keys = projectsResponseSchema
      .parse(response.body)
      .projects.map(({ key }) => key)

    expect(keys).toEqual(['BBB', 'AAA', 'CCC'])
  })

  test('counts the tasks of each project without the trashed ones, workspace by workspace', async () => {
    const team = await createTeam()
    const other = await createTeam()

    function addTaskAs({ token }: Session, slug: string, key: string) {
      return request(server)
        .post(`${projectsPath({ slug })}/${key}/tasks`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'A task' })
    }

    await createAs(team.owner, team, WEBSITE)
    await createAs(team.owner, team, { name: 'Empty', key: 'EMP' })
    await createAs(other.owner, other, WEBSITE)

    await addTaskAs(team.owner, team.slug, PROJECT_KEY)
    await addTaskAs(team.owner, team.slug, PROJECT_KEY)
    await addTaskAs(team.owner, team.slug, PROJECT_KEY)
    await addTaskAs(other.owner, other.slug, PROJECT_KEY)

    await request(server)
      .delete(`${projectsPath(team)}/WEB/tasks/3`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const response = await getAs(team.owner, projectsPath(team))

    const counts = projectsResponseSchema
      .parse(response.body)
      .projects.map(({ key, taskCount }) => [key, taskCount])

    expect(counts).toEqual([
      [PROJECT_KEY, 2],
      ['EMP', 0],
    ])
  })
})
