import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { listSavedAs } from '@tests/support/domain/saved'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  addGuest,
  createProject,
  createTask,
} from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@saved-access-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createProjectWithTask(team: Team, key: string) {
  const { id } = await createProject(api, team, key)

  const task = await createTask(
    api,
    team,
    team.owner,
    { title: `Task of ${key}` },
    key,
  )

  return { id, key, taskId: task.id }
}

async function joinWorkspace(team: Team, { id }: Session) {
  await prisma.db.membership.create({
    data: { userId: id, workspaceId: team.id, role: MEMBER },
  })
}

async function saveBoth(session: Session, project: { id: string; taskId: string }) {
  await api.as(session).put(API_ROUTES.saved.project(project.id))
  await api.as(session).put(API_ROUTES.saved.task(project.taskId))
}

async function countOf(session: Session) {
  const items = await listSavedAs(api, session)

  return items.length
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('saved items when access is lost, on PostgreSQL', () => {
  test('deletes the saved items of a member removed from a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const project = await createProjectWithTask(team, 'AAA')

    const otherProject = await createProjectWithTask(otherTeam, 'BBB')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await saveBoth(member, project)
    await saveBoth(member, otherProject)
    await saveBoth(colleague, project)

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(member.id))

    expect(removeResponse.status).toBe(204)
    expect(await countOf(member)).toBe(2)
    expect(await countOf(colleague)).toBe(2)
    expect(
      (await listSavedAs(api, member)).map(({ workspace }) => workspace.id),
    ).toEqual([otherTeam.id, otherTeam.id])
  })

  test('deletes the saved items of a member who leaves a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const project = await createProjectWithTask(team, 'AAA')

    const otherProject = await createProjectWithTask(otherTeam, 'BBB')

    const member = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await saveBoth(member, project)
    await saveBoth(member, otherProject)

    const left = await api
      .as(member)
      .delete(API_ROUTES.workspace(team.slug).members('me'))

    expect(left.status).toBe(204)
    expect(await countOf(member)).toBe(2)
  })

  test('deletes the saved items of a guest taken off a project, of that project only', async () => {
    const team = await createTeam('Team')

    const first = await createProjectWithTask(team, 'AAA')

    const second = await createProjectWithTask(team, 'BBB')

    const guest = await addMember(team, GUEST)

    const otherGuest = await addMember(team, GUEST)

    for (const { key } of [first, second]) {
      await addGuest(api, team, guest, key)
      await addGuest(api, team, otherGuest, key)
    }

    await saveBoth(guest, first)
    await saveBoth(guest, second)
    await saveBoth(otherGuest, first)

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project(first.key).guests(guest.id))

    const kept = await listSavedAs(api, guest)

    expect(removeResponse.status).toBe(204)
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

    const first = await createProjectWithTask(team, 'AAA')

    const second = await createProjectWithTask(team, 'BBB')

    const otherProject = await createProjectWithTask(otherTeam, 'CCC')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await saveBoth(member, first)
    await saveBoth(member, second)
    await saveBoth(member, otherProject)
    await saveBoth(colleague, first)

    const changed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: GUEST })

    expect(changed.status).toBe(200)
    expect(await countOf(member)).toBe(2)
    expect(await countOf(colleague)).toBe(2)
  })

  test('keeps the saved items of a member whose role changes without losing projects', async () => {
    const team = await createTeam('Team')

    const project = await createProjectWithTask(team, 'AAA')

    const member = await addMember(team, MEMBER)

    await saveBoth(member, project)
    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: 'admin' })

    expect(await countOf(member)).toBe(2)
  })
})
