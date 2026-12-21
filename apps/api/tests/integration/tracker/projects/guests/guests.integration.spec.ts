import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  errorResponseSchema,
  projectGuestResponseSchema,
  projectGuestsResponseSchema,
  projectResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import {
  countGuestRows,
  keysSeenBy,
  postGuest,
} from '@tests/support/domain/project-guests-integration'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@project-guests-integration.test'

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

describe('guests of a project on PostgreSQL', () => {
  test('shows a guest the project they were added to and not the other one', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY, { name: 'Site' })
    await createProject(api, team, 'DIP', { name: 'Diploma' })

    const response = await postGuest(api, team, PROJECT_KEY, guest)

    const opened = await api
      .as(guest)
      .get(API_ROUTES.workspace(team.slug).project().root)
    const hidden = await api
      .as(guest)
      .get(API_ROUTES.workspace(team.slug).project('DIP').root)
    const missing = await api
      .as(guest)
      .get(API_ROUTES.workspace(team.slug).project('NOPE').root)

    expect(response.status).toBe(201)
    expect(projectGuestResponseSchema.parse(response.body).guest.userId).toBe(
      guest.id,
    )
    expect(await keysSeenBy(api, team, guest)).toEqual([PROJECT_KEY])
    expect(opened.status).toBe(200)
    expect(hidden.status).toBe(404)
    expect(errorCodeOf(hidden)).toBe(errorCodeOf(missing))
  })

  test('keeps the other guests of a project apart', async () => {
    const team = await createTeam()
    const first = await addMember(team, GUEST)
    const second = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY)
    await postGuest(api, team, PROJECT_KEY, first)

    expect(await keysSeenBy(api, team, first)).toEqual([PROJECT_KEY])
    expect(await keysSeenBy(api, team, second)).toEqual([])
  })

  test('answers 404 after the guest is removed from the project, who stays in the workspace', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY)
    await postGuest(api, team, PROJECT_KEY, guest)

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().guests(guest.id))
    const opened = await api
      .as(guest)
      .get(API_ROUTES.workspace(team.slug).project().root)
    const again = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().guests(guest.id))

    expect(removeResponse.status).toBe(204)
    expect(opened.status).toBe(404)
    expect(again.status).toBe(404)
    expect(await keysSeenBy(api, team, guest)).toEqual([])
    expect(await prisma.db.membership.count({ where: { userId: guest.id } })).toBe(1)
  })

  test('lists the guests and writes both audit events with the guest as target', async () => {
    const team = await createTeam()
    const guest = await addMember(team, GUEST)

    const project = await createProject(api, team, PROJECT_KEY, { name: 'Site' })

    await postGuest(api, team, PROJECT_KEY, guest)

    const listed = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().guests())

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().guests(guest.id))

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

    await createProject(api, team, PROJECT_KEY)

    const responses = await Promise.all(
      [team.owner, admin, member].map((session) =>
        postGuest(api, team, PROJECT_KEY, session),
      ),
    )

    await postGuest(api, team, PROJECT_KEY, guest)

    const repeated = await postGuest(api, team, PROJECT_KEY, guest)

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

    const project = await createProject(api, team, PROJECT_KEY)

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const added = await postGuest(api, team, PROJECT_KEY, guest)
    const opened = await api
      .as(guest)
      .get(API_ROUTES.workspace(team.slug).project().root)

    expect(added.status).toBe(201)
    expect(
      projectResponseSchema.parse(opened.body).project.archivedAt,
    ).not.toBeNull()
  })

  test('answers 404 for a guest of another workspace and for a foreign project', async () => {
    const team = await createTeam()
    const other = await createTeam()
    const foreignGuest = await addMember(other, GUEST)

    await createProject(api, team, PROJECT_KEY)
    await createProject(api, other, 'OTH')

    const outsider = await postGuest(api, team, PROJECT_KEY, foreignGuest)
    const foreignProject = await postGuest(api, team, 'OTH', foreignGuest)
    const stranger = await api
      .as(await registerUser())
      .get(API_ROUTES.workspace(team.slug).project().guests())

    expect(outsider.status).toBe(404)
    expect(foreignProject.status).toBe(404)
    expect(stranger.status).toBe(404)
    expect(await countGuestRows(prisma, foreignGuest.id)).toBe(0)
  })

  test('lets only an owner and an admin manage the guests', async () => {
    const team = await createTeam()
    const admin = await addMember(team, ADMIN)
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)

    await createProject(api, team, PROJECT_KEY)

    const byAdmin = await api
      .as(admin)
      .post(API_ROUTES.workspace(team.slug).project().guests(), {
        userId: guest.id,
      })

    const statuses = await Promise.all(
      [member, guest].map(async (session) => [
        (
          await api
            .as(session)
            .get(API_ROUTES.workspace(team.slug).project().guests())
        ).status,
        (
          await api
            .as(session)
            .post(API_ROUTES.workspace(team.slug).project().guests(), {
              userId: guest.id,
            })
        ).status,
        (
          await api
            .as(session)
            .delete(API_ROUTES.workspace(team.slug).project().guests(guest.id))
        ).status,
      ]),
    )

    expect(byAdmin.status).toBe(201)
    expect(statuses).toEqual([
      [403, 403, 403],
      [403, 403, 403],
    ])
    expect(await countGuestRows(prisma, guest.id)).toBe(1)
  })
})
