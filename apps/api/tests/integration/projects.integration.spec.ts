import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  projectResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import {
  createIntegrationApp,
  createIntegrationHelpers,
  type Session,
  type Team,
} from '../support/integration'
import { WORKSPACES_PATH } from '../support/requests'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@projects-integration.test'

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

    const stored = await prisma.project.findUnique({ where: { id: project.id } })

    const events = await prisma.auditEvent.findMany({
      where: { workspaceId: team.id, type: AUDIT_EVENT_TYPE.PROJECT_CREATED },
    })

    expect(response.status).toBe(201)
    expect(stored).toMatchObject({
      workspaceId: team.id,
      name: 'Website',
      key: 'WEB',
      description: 'The public site',
      archivedAt: null,
    })
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      actorId: team.owner.id,
      targetId: null,
      details: { projectId: project.id, name: 'Website', key: 'WEB' },
    })
  })

  test('answers 409 KEY_TAKEN for a repeated key and keeps one project and one event', async () => {
    const team = await createTeam()

    await createAs(team.owner, team, WEBSITE)

    const response = await createAs(team.owner, team, {
      name: 'Another site',
      key: 'WEB',
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('CONFLICT')
    expect(error.details).toEqual({ key: 'KEY_TAKEN' })
    expect(await prisma.project.count({ where: { workspaceId: team.id } })).toBe(1)
    expect(
      await prisma.auditEvent.count({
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
    expect(await prisma.project.count({ where: { workspaceId: team.id } })).toBe(0)
  })

  test('deletes the projects with their workspace', async () => {
    const team = await createTeam()

    await createAs(team.owner, team, WEBSITE)

    await prisma.workspace.delete({ where: { id: team.id } })

    expect(await prisma.project.count({ where: { workspaceId: team.id } })).toBe(0)
  })
})
