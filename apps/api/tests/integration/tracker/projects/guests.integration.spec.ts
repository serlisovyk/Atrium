import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  projectGuestResponseSchema,
  projectGuestsResponseSchema,
  projectResponseSchema,
  projectsResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@project-guests-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => server,
    () => prisma,
    EMAIL_DOMAIN,
  )

function workspacePath(team: Pick<Team, 'slug'>, suffix: string) {
  return `${WORKSPACES_PATH}/${team.slug}${suffix}`
}

function guestsPath(team: Pick<Team, 'slug'>, key: string, suffix = '') {
  return workspacePath(team, `/projects/${key}/guests${suffix}`)
}

function callAs(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  const call = request(server)[method](path).set('Authorization', `Bearer ${token}`)

  return body ? call.send(body) : call
}

async function createProject(team: Team, key: string, name = `Project ${key}`) {
  const response = await callAs(
    'post',
    team.owner,
    workspacePath(team, '/projects'),
    {
      name,
      key,
    },
  )

  return projectResponseSchema.parse(response.body).project
}

async function addGuest(team: Team, key: string, guest: Session) {
  return callAs('post', team.owner, guestsPath(team, key), { userId: guest.id })
}

async function keysSeenBy(team: Team, session: Session) {
  const response = await callAs('get', session, workspacePath(team, '/projects'))

  return projectsResponseSchema.parse(response.body).projects.map(({ key }) => key)
}

function changeRole(team: Team, target: Session, role: WorkspaceRole) {
  return callAs('patch', team.owner, workspacePath(team, `/members/${target.id}`), {
    role,
  })
}

function countGuestRows(userId: string) {
  return prisma.db.projectGuest.count({ where: { membership: { userId } } })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('guests of a project on PostgreSQL', () => {
  test('shows a guest the project they were added to and not the other one', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY, 'Site')
    await createProject(team, 'DIP', 'Diploma')

    const response = await addGuest(team, PROJECT_KEY, guest)

    const opened = await callAs('get', guest, workspacePath(team, '/projects/WEB'))
    const hidden = await callAs('get', guest, workspacePath(team, '/projects/DIP'))
    const missing = await callAs('get', guest, workspacePath(team, '/projects/NOPE'))

    expect(response.status).toBe(201)
    expect(projectGuestResponseSchema.parse(response.body).guest.userId).toBe(
      guest.id,
    )
    expect(await keysSeenBy(team, guest)).toEqual([PROJECT_KEY])
    expect(opened.status).toBe(200)
    expect(hidden.status).toBe(404)
    expect(errorResponseSchema.parse(hidden.body).error.code).toBe(
      errorResponseSchema.parse(missing.body).error.code,
    )
  })

  test('keeps the other guests of a project apart', async () => {
    const team = await createTeam()
    const first = await addMember(team, GUEST)
    const second = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)
    await addGuest(team, PROJECT_KEY, first)

    expect(await keysSeenBy(team, first)).toEqual([PROJECT_KEY])
    expect(await keysSeenBy(team, second)).toEqual([])
  })

  test('answers 404 after the guest is removed from the project, who stays in the workspace', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)
    await addGuest(team, PROJECT_KEY, guest)

    const removed = await callAs(
      'delete',
      team.owner,
      guestsPath(team, PROJECT_KEY, `/${guest.id}`),
    )
    const opened = await callAs('get', guest, workspacePath(team, '/projects/WEB'))
    const again = await callAs(
      'delete',
      team.owner,
      guestsPath(team, PROJECT_KEY, `/${guest.id}`),
    )

    expect(removed.status).toBe(204)
    expect(opened.status).toBe(404)
    expect(again.status).toBe(404)
    expect(await keysSeenBy(team, guest)).toEqual([])
    expect(await prisma.db.membership.count({ where: { userId: guest.id } })).toBe(1)
  })

  test('lists the guests and writes both audit events with the guest as target', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    const project = await createProject(team, PROJECT_KEY, 'Site')

    await addGuest(team, PROJECT_KEY, guest)

    const listed = await callAs('get', team.owner, guestsPath(team, PROJECT_KEY))

    await callAs('delete', team.owner, guestsPath(team, PROJECT_KEY, `/${guest.id}`))

    const events = await prisma.db.auditEvent.findMany({
      where: {
        workspaceId: team.id,
        type: {
          in: [
            AUDIT_EVENT_TYPE.PROJECT_GUEST_ADDED,
            AUDIT_EVENT_TYPE.PROJECT_GUEST_REMOVED,
          ],
        },
      },
      orderBy: { createdAt: 'asc' },
    })

    expect(
      projectGuestsResponseSchema
        .parse(listed.body)
        .guests.map(({ userId }) => userId),
    ).toEqual([guest.id])
    expect(events.map(({ type }) => type)).toEqual([
      AUDIT_EVENT_TYPE.PROJECT_GUEST_ADDED,
      AUDIT_EVENT_TYPE.PROJECT_GUEST_REMOVED,
    ])
    for (const event of events) {
      expect(event).toMatchObject({
        actorId: team.owner.id,
        targetId: guest.id,
        details: { projectId: project.id, name: 'Site', key: PROJECT_KEY },
      })
    }
  })

  test('answers 422 NOT_A_GUEST for every other role and 409 for a repeat', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)

    const responses = await Promise.all(
      [team.owner, admin, member].map((session) =>
        addGuest(team, PROJECT_KEY, session),
      ),
    )

    await addGuest(team, PROJECT_KEY, guest)

    const repeated = await addGuest(team, PROJECT_KEY, guest)

    expect(responses.map(({ status }) => status)).toEqual([422, 422, 422])
    expect(errorResponseSchema.parse(responses[0]?.body).error.code).toBe(
      'NOT_A_GUEST',
    )
    expect(repeated.status).toBe(409)
    expect(
      await prisma.db.projectGuest.count({
        where: { project: { workspaceId: team.id } },
      }),
    ).toBe(1)
  })

  test('adds a guest to an archived project and keeps it visible to them', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    const project = await createProject(team, PROJECT_KEY)

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const added = await addGuest(team, PROJECT_KEY, guest)
    const opened = await callAs('get', guest, workspacePath(team, '/projects/WEB'))

    expect(added.status).toBe(201)
    expect(
      projectResponseSchema.parse(opened.body).project.archivedAt,
    ).not.toBeNull()
  })

  test('answers 404 for a guest of another workspace and for a foreign project', async () => {
    const team = await createTeam()
    const other = await createTeam()
    const foreignGuest = await addMember(other, GUEST)

    await createProject(team, PROJECT_KEY)
    await createProject(other, 'OTH')

    const outsider = await addGuest(team, PROJECT_KEY, foreignGuest)
    const foreignProject = await addGuest(team, 'OTH', foreignGuest)
    const stranger = await callAs(
      'get',
      await registerUser(),
      guestsPath(team, PROJECT_KEY),
    )

    expect(outsider.status).toBe(404)
    expect(foreignProject.status).toBe(404)
    expect(stranger.status).toBe(404)
    expect(await countGuestRows(foreignGuest.id)).toBe(0)
  })

  test('lets only an owner and an admin manage the guests', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)

    const byAdmin = await callAs('post', admin, guestsPath(team, PROJECT_KEY), {
      userId: guest.id,
    })

    const statuses = await Promise.all(
      [member, guest].map(async (session) => [
        (await callAs('get', session, guestsPath(team, PROJECT_KEY))).status,
        (
          await callAs('post', session, guestsPath(team, PROJECT_KEY), {
            userId: guest.id,
          })
        ).status,
        (
          await callAs(
            'delete',
            session,
            guestsPath(team, PROJECT_KEY, `/${guest.id}`),
          )
        ).status,
      ]),
    )

    expect(byAdmin.status).toBe(201)
    expect(statuses).toEqual([
      [403, 403, 403],
      [403, 403, 403],
    ])
    expect(await countGuestRows(guest.id)).toBe(1)
  })
})

describe('what takes the guest rows away on PostgreSQL', () => {
  test('answers 404 to a guest who left the workspace and deletes the row', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)
    await addGuest(team, PROJECT_KEY, guest)

    const left = await callAs('delete', guest, workspacePath(team, '/members/me'))

    expect(left.status).toBe(204)
    expect(await countGuestRows(guest.id)).toBe(0)
    expect(
      (await callAs('get', guest, workspacePath(team, '/projects/WEB'))).status,
    ).toBe(404)
  })

  test('answers 404 to a guest removed from the workspace and deletes the row', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)
    await addGuest(team, PROJECT_KEY, guest)

    const removed = await callAs(
      'delete',
      team.owner,
      workspacePath(team, `/members/${guest.id}`),
    )

    expect(removed.status).toBe(204)
    expect(await countGuestRows(guest.id)).toBe(0)
    expect(
      (await callAs('get', guest, workspacePath(team, '/projects/WEB'))).status,
    ).toBe(404)
  })

  test('deletes the rows with their project and with their workspace', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    const project = await createProject(team, PROJECT_KEY)

    await addGuest(team, PROJECT_KEY, guest)
    await prisma.db.project.delete({ where: { id: project.id } })

    expect(await countGuestRows(guest.id)).toBe(0)

    const second = await createProject(team, 'API')

    await addGuest(team, 'API', guest)
    await prisma.db.workspace.delete({ where: { id: team.id } })

    expect(
      await prisma.db.projectGuest.count({ where: { projectId: second.id } }),
    ).toBe(0)
  })

  test.each([MEMBER, ADMIN])(
    'deletes the rows of a guest promoted to %s',
    async (role) => {
      const team = await createTeam()
      const guest = await addMember(team, GUEST)
      const other = await addMember(team, GUEST)

      await createProject(team, PROJECT_KEY)
      await addGuest(team, PROJECT_KEY, guest)
      await addGuest(team, PROJECT_KEY, other)

      const promoted = await changeRole(team, guest, role)

      expect(promoted.status).toBe(200)
      expect(await countGuestRows(guest.id)).toBe(0)
      expect(await countGuestRows(other.id)).toBe(1)
    },
  )

  test('starts a member demoted to guest with no projects, even after a promotion and a demotion', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)
    await addGuest(team, PROJECT_KEY, guest)
    await changeRole(team, guest, MEMBER)

    const memberKeys = await keysSeenBy(team, guest)

    await changeRole(team, guest, GUEST)

    expect(memberKeys).toEqual([PROJECT_KEY])
    expect(await keysSeenBy(team, guest)).toEqual([])
  })

  test('deletes the rows of a guest who becomes the owner by transfer', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(team, PROJECT_KEY)
    await addGuest(team, PROJECT_KEY, guest)

    const transferred = await callAs(
      'post',
      team.owner,
      workspacePath(team, '/transfer'),
      {
        userId: guest.id,
      },
    )

    expect(transferred.status).toBe(200)
    expect(await countGuestRows(guest.id)).toBe(0)
    expect(await keysSeenBy(team, guest)).toEqual([PROJECT_KEY])
  })
})

describe('the schema of the guest rows', () => {
  test('refuses the same guest twice in one project', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    const project = await createProject(team, PROJECT_KEY)
    const membership = await prisma.db.membership.findFirstOrThrow({
      where: { userId: guest.id },
    })

    const data = { projectId: project.id, membershipId: membership.id }

    await prisma.db.projectGuest.create({ data })

    await expect(prisma.db.projectGuest.create({ data })).rejects.toMatchObject({
      code: 'P2002',
    })
  })
})
