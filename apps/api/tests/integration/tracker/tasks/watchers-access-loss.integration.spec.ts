import type { INestApplication } from '@nestjs/common'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { callAs } from '@tests/support/http/call-as'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  addGuest,
  createProject,
  createTask,
  taskPath,
  workspacePath,
} from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-watchers-access-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

interface Seeded {
  key: string
  number: number
  taskId: string
}

async function seedProject(team: Team, key: string): Promise<Seeded> {
  await createProject(server, team, key)

  const task = await createTask(server, team, team.owner, {}, key)

  return { key, number: task.number, taskId: task.id }
}

async function joinWorkspace(team: Team, { id }: Session) {
  await prisma.db.membership.create({
    data: { userId: id, workspaceId: team.id, role: MEMBER },
  })
}

async function watchTask(team: Team, as: Session, seeded: Seeded) {
  const url = taskPath(team, seeded.number, '/watch', seeded.key)

  await callAs(server, 'put', as, url)
}

async function unwatch(team: Team, as: Session, seeded: Seeded) {
  await callAs(
    server,
    'delete',
    as,
    taskPath(team, seeded.number, '/watch', seeded.key),
  )
}

function rowsOf({ id }: Session) {
  return prisma.db.taskWatcher.count({ where: { userId: id } })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    )

    expect(removed.status).toBe(204)
    expect(await rowsOf(member)).toBe(1)
    expect(await rowsOf(colleague)).toBe(1)
  })

  test('deletes the rows of a member who leaves a workspace, of that workspace only', async () => {
    const team = await createTeam('Team')

    const otherTeam = await createTeam('Other')

    const seeded = await seedProject(team, 'AAA')

    const other = await seedProject(otherTeam, 'BBB')

    const member = await addMember(team, MEMBER)

    await joinWorkspace(otherTeam, member)
    await watchTask(team, member, seeded)
    await watchTask(otherTeam, member, other)

    const left = await callAs(
      server,
      'delete',
      member,
      workspacePath(team, '/members/me'),
    )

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
      await addGuest(server, team, guest, key)
      await addGuest(server, team, otherGuest, key)
    }

    await watchTask(team, guest, first)
    await watchTask(team, guest, second)
    await watchTask(team, otherGuest, first)

    const removed = await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/projects/${first.key}/guests/${guest.id}`),
    )

    expect(removed.status).toBe(204)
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

    const changed = await callAs(
      server,
      'patch',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    ).send({ role: GUEST })

    expect(changed.status).toBe(200)
    expect(await rowsOf(member)).toBe(1)
    expect(await rowsOf(colleague)).toBe(1)
  })

  test('keeps the rows of a member whose role changes without losing projects', async () => {
    const team = await createTeam('Team')

    const seeded = await seedProject(team, 'AAA')

    const member = await addMember(team, MEMBER)

    await watchTask(team, member, seeded)
    await callAs(
      server,
      'patch',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    ).send({ role: 'admin' })

    expect(await rowsOf(member)).toBe(1)
  })

  test('starts a person who was removed and came back as if they had never touched the task', async () => {
    const team = await createTeam('Team')

    const seeded = await seedProject(team, 'AAA')

    const member = await addMember(team, MEMBER)

    await unwatch(team, member, seeded)
    await callAs(
      server,
      'delete',
      team.owner,
      workspacePath(team, `/members/${member.id}`),
    )
    await joinWorkspace(team, member)

    expect(await rowsOf(member)).toBe(0)
  })
})
