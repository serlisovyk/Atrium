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
import {
  createIntegrationApp,
  createIntegrationHelpers,
  type Session,
  type Team,
} from '../../support/integration'
import { WORKSPACES_PATH } from '../../support/requests'

const { ADMIN, MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@projects-manage-integration.test'

const WEBSITE = { name: 'Website', key: 'WEB' }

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

function patchAs({ token }: Session, path: string, body: object) {
  return request(server)
    .patch(path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function postAs({ token }: Session, path: string) {
  return request(server).post(path).set('Authorization', `Bearer ${token}`)
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('renaming, archiving and restoring a project on PostgreSQL', () => {
  test('lets an admin rename a project and writes the event with the old and new name', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    await createAs(team.owner, team, WEBSITE)

    const response = await patchAs(admin, projectsPath(team, '/WEB'), {
      name: 'Web app',
    })

    const events = await prisma.auditEvent.findMany({
      where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_RENAMED },
    })

    expect(response.status).toBe(200)
    expect(projectResponseSchema.parse(response.body).project.name).toBe('Web app')
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      actorId: admin.id,
      details: { key: 'WEB', from: 'Website', to: 'Web app' },
    })
  })

  test('archives and restores a project, keeps it in the list and writes both events', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)

    await createAs(team.owner, team, WEBSITE)

    const archived = await postAs(admin, projectsPath(team, '/WEB/archive'))

    const listed = await getAs(team.owner, projectsPath(team))

    const storedProject = await prisma.project.findFirst({
      where: { workspaceId: team.id, key: 'WEB' },
    })

    const restored = await postAs(team.owner, projectsPath(team, '/WEB/restore'))

    const types = (
      await prisma.auditEvent.findMany({ where: { workspaceId: team.id } })
    ).map(({ type }) => type)

    expect(archived.status).toBe(200)
    expect(
      projectResponseSchema.parse(archived.body).project.archivedAt,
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

    await createAs(team.owner, team, WEBSITE)
    await postAs(team.owner, projectsPath(team, '/WEB/archive'))

    const response = await patchAs(team.owner, projectsPath(team, '/WEB'), {
      name: 'Renamed',
    })

    const storedProject = await prisma.project.findFirst({
      where: { workspaceId: team.id, key: 'WEB' },
    })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(storedProject?.name).toBe('Website')
  })

  test('answers 403 to a member and 404 to a stranger and to another workspace', async () => {
    const team = await createTeam()
    const other = await createTeam()
    const member = await addMember(team, MEMBER)
    const stranger = await registerUser()

    await createAs(team.owner, team, WEBSITE)

    const body = { name: 'Hacked' }

    const statuses = await Promise.all([
      patchAs(member, projectsPath(team, '/WEB'), body),
      patchAs(stranger, projectsPath(team, '/WEB'), body),
      patchAs(other.owner, projectsPath(team, '/WEB'), body),
      postAs(member, projectsPath(team, '/WEB/archive')),
      postAs(other.owner, projectsPath(team, '/WEB/archive')),
    ]).then((responses) => responses.map(({ status }) => status))

    const storedProject = await prisma.project.findFirst({
      where: { workspaceId: team.id, key: 'WEB' },
    })

    expect(statuses).toEqual([403, 404, 404, 403, 404])
    expect(storedProject).toMatchObject({ name: 'Website', archivedAt: null })
  })
})
