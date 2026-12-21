import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { listAs, seedNotification } from '@tests/support/domain/notifications'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@notifications-access-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function joinWorkspace(team: Team, { id }: Session) {
  await prisma.db.membership.create({
    data: { userId: id, workspaceId: team.id, role: MEMBER },
  })
}

async function idsOf(session: Session) {
  const { items } = await listAs(api, session)

  return items.map(({ id }) => id).toSorted()
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('notifications when access is lost, on PostgreSQL', () => {
  test('deletes the notifications of a member removed from a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)

    await seedNotification(prisma, { userId: member.id, workspaceId: team.id })

    const kept = await seedNotification(prisma, {
      userId: member.id,
      workspaceId: otherTeam.id,
    })

    const colleagueRow = await seedNotification(prisma, {
      userId: colleague.id,
      workspaceId: team.id,
    })

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(member.id))

    expect(removeResponse.status).toBe(204)
    expect(await idsOf(member)).toEqual([kept.id])
    expect(await idsOf(colleague)).toEqual([colleagueRow.id])
  })

  test('deletes the notifications of a member who leaves a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const member = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)

    await seedNotification(prisma, { userId: member.id, workspaceId: team.id })

    const kept = await seedNotification(prisma, {
      userId: member.id,
      workspaceId: otherTeam.id,
    })

    const left = await api
      .as(member)
      .delete(API_ROUTES.workspace(team.slug).members('me'))

    expect(left.status).toBe(204)
    expect(await idsOf(member)).toEqual([kept.id])
  })

  test('deletes the notifications of a guest taken off a project, of that project only', async () => {
    const team = await createTeam('Team')

    const first = await createProject(api, team, 'AAA')

    const second = await createProject(api, team, 'BBB')

    const guest = await addMember(team, GUEST)

    const otherGuest = await addMember(team, GUEST)

    for (const { key } of [first, second]) {
      await api
        .as(team.owner)
        .post(API_ROUTES.workspace(team.slug).project(key).guests(), {
          userId: guest.id,
        })
    }

    await seedNotification(prisma, {
      userId: guest.id,
      workspaceId: team.id,
      projectId: first.id,
    })

    const kept = await seedNotification(prisma, {
      userId: guest.id,
      workspaceId: team.id,
      projectId: second.id,
    })

    const otherRow = await seedNotification(prisma, {
      userId: otherGuest.id,
      workspaceId: team.id,
      projectId: first.id,
    })

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project(first.key).guests(guest.id))

    expect(removeResponse.status).toBe(204)
    expect(await idsOf(guest)).toEqual([kept.id])
    expect(await idsOf(otherGuest)).toEqual([otherRow.id])
  })

  test('deletes the notifications of the projects of a member demoted to a guest, and keeps the ones of the workspace and of other workspaces', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const first = await createProject(api, team, 'AAA')

    const second = await createProject(api, team, 'BBB')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)

    for (const { id } of [first, second]) {
      await seedNotification(prisma, {
        userId: member.id,
        workspaceId: team.id,
        projectId: id,
      })
    }

    const kept = await seedNotification(prisma, {
      userId: member.id,
      workspaceId: team.id,
    })

    const otherWorkspace = await seedNotification(prisma, {
      userId: member.id,
      workspaceId: otherTeam.id,
    })

    const colleagueRow = await seedNotification(prisma, {
      userId: colleague.id,
      workspaceId: team.id,
      projectId: first.id,
    })

    const changed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: GUEST })

    expect(changed.status).toBe(200)
    expect(await idsOf(member)).toEqual([kept.id, otherWorkspace.id].toSorted())
    expect(await idsOf(colleague)).toEqual([colleagueRow.id])
  })

  test('keeps the notifications of a member whose role changes without losing projects', async () => {
    const team = await createTeam('Team')

    const project = await createProject(api, team, 'AAA')

    const member = await addMember(team, MEMBER)

    const row = await seedNotification(prisma, {
      userId: member.id,
      workspaceId: team.id,
      projectId: project.id,
    })

    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: 'admin' })

    expect(await idsOf(member)).toEqual([row.id])
  })

  test('deletes the notifications of a project and of a workspace deleted for good', async () => {
    const team = await createTeam('Team')

    const project = await createProject(api, team, 'AAA')

    const { owner } = team

    await seedNotification(prisma, {
      userId: owner.id,
      workspaceId: team.id,
      projectId: project.id,
    })

    const bare = await seedNotification(prisma, { userId: owner.id })

    await prisma.db.project.delete({ where: { id: project.id } })

    const afterProject = await idsOf(owner)

    await seedNotification(prisma, { userId: owner.id, workspaceId: team.id })
    await prisma.db.workspace.delete({ where: { id: team.id } })

    expect(afterProject).toEqual([bare.id])
    expect(await idsOf(owner)).toEqual([bare.id])
  })
})
