import type { INestApplication } from '@nestjs/common'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  listSavedAs,
  savedProjectPath,
  savedTaskPath,
} from '@tests/support/domain/saved'
import { callAs } from '@tests/support/http/call-as'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@saved-access-integration.test'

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

  const { id } = projectResponseSchema.parse(response.body).project

  const task = await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, `/projects/${key}/tasks`),
  ).send({ title: `Task of ${key}` })

  return { id, key, taskId: taskResponseSchema.parse(task.body).task.id }
}

async function joinWorkspace(team: Team, { id }: Session) {
  await prisma.db.membership.create({
    data: { userId: id, workspaceId: team.id, role: MEMBER },
  })
}

async function saveBoth(session: Session, project: { id: string; taskId: string }) {
  await callAs(server, 'put', session, savedProjectPath(project.id))
  await callAs(server, 'put', session, savedTaskPath(project.taskId))
}

async function countOf(session: Session) {
  const items = await listSavedAs(server, session)

  return items.length
}

async function addGuest(team: Team, projectKey: string, guest: Session) {
  await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, `/projects/${projectKey}/guests`),
  ).send({ userId: guest.id })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('saved items when access is lost, on PostgreSQL', () => {
  test('deletes the saved items of a member removed from a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const project = await createProject(team, 'AAA')

    const otherProject = await createProject(otherTeam, 'BBB')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await saveBoth(member, project)
    await saveBoth(member, otherProject)
    await saveBoth(colleague, project)

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    )

    expect(removed.status).toBe(204)
    expect(await countOf(member)).toBe(2)
    expect(await countOf(colleague)).toBe(2)
    expect(
      (await listSavedAs(server, member)).map(({ workspace }) => workspace.id),
    ).toEqual([otherTeam.id, otherTeam.id])
  })

  test('deletes the saved items of a member who leaves a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const project = await createProject(team, 'AAA')

    const otherProject = await createProject(otherTeam, 'BBB')

    const member = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await saveBoth(member, project)
    await saveBoth(member, otherProject)

    const left = await callAs(
      server,
      'delete',
      member,
      workspacePath(team, '/members/me'),
    )

    expect(left.status).toBe(204)
    expect(await countOf(member)).toBe(2)
  })

  test('deletes the saved items of a guest taken off a project, of that project only', async () => {
    const team = await createTeam('Team')

    const first = await createProject(team, 'AAA')

    const second = await createProject(team, 'BBB')

    const guest = await addMember(team, GUEST)

    const otherGuest = await addMember(team, GUEST)

    for (const { key } of [first, second]) {
      await addGuest(team, key, guest)
      await addGuest(team, key, otherGuest)
    }

    await saveBoth(guest, first)
    await saveBoth(guest, second)
    await saveBoth(otherGuest, first)

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/projects/${first.key}/guests/${guest.id}`),
    )

    const kept = await listSavedAs(server, guest)

    expect(removed.status).toBe(204)
    expect(kept).toHaveLength(2)
    expect(
      kept.map((item) =>
        item.kind === 'task' ? item.task.project.id : item.project.id,
      ),
    ).toEqual([second.id, second.id])
    expect(await countOf(otherGuest)).toBe(2)
  })

  test('deletes the saved items of the projects of a member demoted to a guest, and keeps the other workspaces', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const first = await createProject(team, 'AAA')

    const second = await createProject(team, 'BBB')

    const otherProject = await createProject(otherTeam, 'CCC')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await saveBoth(member, first)
    await saveBoth(member, second)
    await saveBoth(member, otherProject)
    await saveBoth(colleague, first)

    const changed = await callAs(
      server,
      'patch',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    ).send({ role: GUEST })

    expect(changed.status).toBe(200)
    expect(await countOf(member)).toBe(2)
    expect(await countOf(colleague)).toBe(2)
  })

  test('keeps the saved items of a member whose role changes without losing projects', async () => {
    const team = await createTeam('Team')

    const project = await createProject(team, 'AAA')

    const member = await addMember(team, MEMBER)

    await saveBoth(member, project)
    await callAs(
      server,
      'patch',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    ).send({ role: 'admin' })

    expect(await countOf(member)).toBe(2)
  })
})
