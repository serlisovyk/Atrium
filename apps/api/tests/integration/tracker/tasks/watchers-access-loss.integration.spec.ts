import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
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

const EMAIL_DOMAIN = '@task-watchers-access-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

interface Seeded {
  key: string
  number: number
  taskId: string
}

async function seedProject(team: Team, key: string): Promise<Seeded> {
  await createProject(api, team, key)

  const task = await createTask(api, team, team.owner, {}, key)

  return { key, number: task.number, taskId: task.id }
}

async function joinWorkspace(team: Team, { id }: Session) {
  await prisma.db.membership.create({
    data: { userId: id, workspaceId: team.id, role: MEMBER },
  })
}

async function watchTask(team: Team, actor: Session, seeded: Seeded) {
  const url = API_ROUTES.workspace(team.slug)
    .project(seeded.key)
    .task(seeded.number).watch

  await api.as(actor).put(url)
}

async function unwatch(team: Team, actor: Session, seeded: Seeded) {
  await api
    .as(actor)
    .delete(
      API_ROUTES.workspace(team.slug).project(seeded.key).task(seeded.number).watch,
    )
}

function rowsOf({ id }: Session) {
  return prisma.db.taskWatcher.count({ where: { userId: id } })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('task watch rows when access is lost, on PostgreSQL', () => {
  test('deletes the rows of a member removed from a workspace, the unwatched ones too, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const watched = await seedProject(team, 'AAA')

    const stopped = await seedProject(team, 'BBB')

    const other = await seedProject(otherTeam, 'CCC')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await watchTask(team, member, watched)
    await unwatch(team, member, stopped)
    await watchTask(otherTeam, member, other)
    await watchTask(team, colleague, watched)

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(member.id))

    expect(removeResponse.status).toBe(204)
    expect(await rowsOf(member)).toBe(1)
    expect(await rowsOf(colleague)).toBe(1)
  })

  test('deletes the rows of a member who leaves a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const project = await seedProject(team, 'AAA')

    const other = await seedProject(otherTeam, 'BBB')

    const member = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await watchTask(team, member, project)
    await watchTask(otherTeam, member, other)

    const left = await api
      .as(member)
      .delete(API_ROUTES.workspace(team.slug).members('me'))

    expect(left.status).toBe(204)
    expect(await rowsOf(member)).toBe(1)
  })

  test('deletes the rows of a guest taken off a project, of that project only', async () => {
    const team = await createTeam('Team')

    const first = await seedProject(team, 'AAA')

    const second = await seedProject(team, 'BBB')

    const guest = await addMember(team, GUEST)

    const otherGuest = await addMember(team, GUEST)

    for (const { key } of [first, second]) {
      await addGuest(api, team, guest, key)
      await addGuest(api, team, otherGuest, key)
    }

    await watchTask(team, guest, first)
    await watchTask(team, guest, second)
    await watchTask(team, otherGuest, first)

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project(first.key).guests(guest.id))

    expect(removeResponse.status).toBe(204)
    expect(await rowsOf(guest)).toBe(1)
    expect(await rowsOf(otherGuest)).toBe(1)
  })

  test('deletes the rows of the projects of a member demoted to a guest, and keeps the other workspaces', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const first = await seedProject(team, 'AAA')

    const second = await seedProject(team, 'BBB')

    const other = await seedProject(otherTeam, 'CCC')

    const member = await addMember(team, MEMBER)

    const colleague = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await watchTask(team, member, first)
    await watchTask(team, member, second)
    await watchTask(otherTeam, member, other)
    await watchTask(team, colleague, first)

    const changed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: GUEST })

    expect(changed.status).toBe(200)
    expect(await rowsOf(member)).toBe(1)
    expect(await rowsOf(colleague)).toBe(1)
  })

  test('keeps the rows of a member whose role changes without losing projects', async () => {
    const team = await createTeam('Team')

    const project = await seedProject(team, 'AAA')

    const member = await addMember(team, MEMBER)

    await watchTask(team, member, project)
    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).members(member.id), { role: 'admin' })

    expect(await rowsOf(member)).toBe(1)
  })

  test('starts a person who was removed and came back as if they had never touched the task', async () => {
    const team = await createTeam('Team')

    const project = await seedProject(team, 'AAA')

    const member = await addMember(team, MEMBER)

    await unwatch(team, member, project)
    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(member.id))
    await joinWorkspace(team, member)

    expect(await rowsOf(member)).toBe(0)
  })
})
