import type { INestApplication } from '@nestjs/common'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { projectResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { listAs, seedNotification } from '@tests/support/domain/notifications'
import { callAs } from '@tests/support/http/call-as'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@notifications-access-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function workspacePath(team: Pick<Team, 'slug'>, suffix: string) {
  return `${WORKSPACES_PATH}/${team.slug}${suffix}`
}

async function createProject(team: Team, key: string) {
  const response = await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, '/projects'),
  ).send({ name: `Project ${key}`, key })

  return projectResponseSchema.parse(response.body).project
}

async function joinWorkspace(team: Team, { id }: Session) {
  await prisma.db.membership.create({
    data: { userId: id, workspaceId: team.id, role: MEMBER },
  })
}

async function idsOf(session: Session) {
  const { items } = await listAs(server, session)

  return items.map(({ id }) => id).toSorted()
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    )

    expect(removed.status).toBe(204)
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

    const left = await callAs(
      server,
      'delete',
      member,
      workspacePath(team, '/members/me'),
    )

    expect(left.status).toBe(204)
    expect(await idsOf(member)).toEqual([kept.id])
  })

  test('deletes the notifications of a guest taken off a project, of that project only', async () => {
    const team = await createTeam('Team')

    const first = await createProject(team, 'AAA')

    const second = await createProject(team, 'BBB')

    const guest = await addMember(team, GUEST)

    const otherGuest = await addMember(team, GUEST)

    for (const { key } of [first, second]) {
      await callAs(
        server,
        'post',
        team.owner,
        workspacePath(team, `/projects/${key}/guests`),
      ).send({ userId: guest.id })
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

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/projects/${first.key}/guests/${guest.id}`),
    )

    expect(removed.status).toBe(204)
    expect(await idsOf(guest)).toEqual([kept.id])
    expect(await idsOf(otherGuest)).toEqual([otherRow.id])
  })

  test('deletes the notifications of the projects of a member demoted to a guest, and keeps the ones of the workspace and of other workspaces', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const first = await createProject(team, 'AAA')

    const second = await createProject(team, 'BBB')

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

    const changed = await callAs(
      server,
      'patch',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    ).send({ role: GUEST })

    expect(changed.status).toBe(200)
    expect(await idsOf(member)).toEqual([kept.id, otherWorkspace.id].toSorted())
    expect(await idsOf(colleague)).toEqual([colleagueRow.id])
  })

  test('keeps the notifications of a member whose role changes without losing projects', async () => {
    const team = await createTeam('Team')

    const project = await createProject(team, 'AAA')

    const member = await addMember(team, MEMBER)

    const row = await seedNotification(prisma, {
      userId: member.id,
      workspaceId: team.id,
      projectId: project.id,
    })

    await callAs(
      server,
      'patch',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    ).send({ role: 'admin' })

    expect(await idsOf(member)).toEqual([row.id])
  })

  test('deletes the notifications of a project and of a workspace deleted for good', async () => {
    const team = await createTeam('Team')

    const project = await createProject(team, 'AAA')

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
