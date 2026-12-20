import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  taskResponseSchema,
  timeEntriesResponseSchema,
  timeEntryResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY, USER_NAME } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  createProject,
  createTask,
  taskPath,
} from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@time-entries-integration.test'

const DAY = '2026-12-11'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function sendAs(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  const call = request(server)[method](path).set('Authorization', `Bearer ${token}`)

  return body ? call.send(body) : call
}

function projectPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

async function createScene() {
  const team = await createTeam('Team')

  const project = await createProject(server, team, PROJECT_KEY, {
    name: 'Website',
  })

  return {
    team,
    project,
    task: await createTask(server, team, team.owner, { title: 'Task' }),
  }
}

async function log(
  team: Team,
  session: Session,
  number: number,
  minutes: number,
  extra: object = {},
) {
  const response = await sendAs(
    'post',
    session,
    taskPath(team, number, '/time-entries'),
    {
      date: DAY,
      minutes,
      ...extra,
    },
  )

  expect(response.status).toBe(201)

  return timeEntryResponseSchema.parse(response.body).entry
}

async function readTask(team: Team, session: Session, number: number) {
  const response = await sendAs('get', session, taskPath(team, number))

  return taskResponseSchema.parse(response.body).task
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the time entries of a task on PostgreSQL', () => {
  test('90 minutes on a task and 30 on its subtask show 2 hours in the task, and the day comes back as sent', async () => {
    const { team, task } = await createScene()

    const member = await addMember(team, MEMBER)

    const subtask = await createTask(server, team, team.owner, {
      title: 'Sub',
      parentId: task.id,
    })

    const entry = await log(team, member, task.number, 90, { note: 'Review' })

    await log(team, member, subtask.number, 30)

    expect(entry).toMatchObject({
      taskId: task.id,
      date: DAY,
      minutes: 90,
      note: 'Review',
      author: { id: member.id, name: USER_NAME },
    })
    expect(await readTask(team, member, task.number)).toMatchObject({
      spentMinutes: 90,
      spentWithSubtasksMinutes: 120,
    })
    expect(await readTask(team, member, subtask.number)).toMatchObject({
      spentMinutes: 30,
      spentWithSubtasksMinutes: 30,
    })
  })

  test('sums the entries of every author in the task list', async () => {
    const { team, task } = await createScene()

    const member = await addMember(team, MEMBER)

    await log(team, member, task.number, 20)
    await log(team, team.owner, task.number, 25)

    const list = await sendAs(
      'get',
      member,
      projectPath(team, `/${PROJECT_KEY}/tasks`),
    )

    expect(list.body).toMatchObject({
      tasks: [{ id: task.id, spentMinutes: 45, spentWithSubtasksMinutes: 45 }],
    })
  })

  test('changes and deletes only the own entry, an admin included', async () => {
    const { team, task } = await createScene()

    const member = await addMember(team, MEMBER)
    const admin = await addMember(team, ADMIN)

    const entry = await log(team, member, task.number, 30)

    const path = taskPath(team, task.number, `/time-entries/${entry.id}`)

    const byAdmin = await sendAs('patch', admin, path, { minutes: 5 })
    const deletedByAdmin = await sendAs('delete', admin, path)
    const byAuthor = await sendAs('patch', member, path, {
      minutes: 45,
      date: '2026-12-10',
    })

    expect([byAdmin.status, deletedByAdmin.status, byAuthor.status]).toEqual([
      403, 403, 200,
    ])
    expect(timeEntryResponseSchema.parse(byAuthor.body).entry).toMatchObject({
      minutes: 45,
      date: '2026-12-10',
    })

    const removed = await sendAs('delete', member, path)

    expect(removed.status).toBe(204)
    expect(await prisma.db.timeEntry.count({ where: { id: entry.id } })).toBe(0)
  })

  test('lets a guest log time only on the task they are the assignee of', async () => {
    const { team, task } = await createScene()

    const guest = await addMember(team, GUEST)

    await sendAs('post', team.owner, projectPath(team, `/${PROJECT_KEY}/guests`), {
      userId: guest.id,
    })

    const own = await createTask(server, team, team.owner, {
      title: 'Mine',
      assigneeId: guest.id,
    })

    const denied = await sendAs(
      'post',
      guest,
      taskPath(team, task.number, '/time-entries'),
      { date: DAY, minutes: 10 },
    )

    const entry = await log(team, guest, own.number, 10)

    expect(denied.status).toBe(403)
    expect(entry.author?.id).toBe(guest.id)
  })

  test('keeps the author named after they leave the workspace', async () => {
    const { team, task } = await createScene()

    const member = await addMember(team, MEMBER)

    await log(team, member, task.number, 15)

    await prisma.db.membership.deleteMany({
      where: { userId: member.id, workspaceId: team.id },
    })

    const response = await sendAs(
      'get',
      team.owner,
      taskPath(team, task.number, '/time-entries'),
    )

    expect(timeEntriesResponseSchema.parse(response.body).entries).toMatchObject([
      { author: { id: member.id, name: USER_NAME } },
    ])
  })

  test('deletes the entries with their task deleted for good, and a parent takes its subtasks with them', async () => {
    const { team, task } = await createScene()

    const subtask = await createTask(server, team, team.owner, {
      title: 'Sub',
      parentId: task.id,
    })

    const own = await log(team, team.owner, task.number, 10)
    const inSubtask = await log(team, team.owner, subtask.number, 10)

    const removed = await sendAs('delete', team.owner, taskPath(team, task.number))

    const kept = await prisma.db.timeEntry.count({
      where: { id: { in: [own.id, inSubtask.id] } },
    })

    const purged = await sendAs(
      'delete',
      team.owner,
      taskPath(team, task.number).replace(/\/tasks\/\d+$/, `/trash/${task.number}`),
    )

    expect(removed.status).toBe(204)
    expect(kept).toBe(2)
    expect(purged.status).toBe(204)
    expect(
      await prisma.db.timeEntry.count({
        where: { id: { in: [own.id, inSubtask.id] } },
      }),
    ).toBe(0)
  })

  test('answers 404 to another workspace on every route, and changes nothing', async () => {
    const { team, task } = await createScene()

    const entry = await log(team, team.owner, task.number, 30)

    const other = await createTeam('Other')

    const path = taskPath(team, task.number, '/time-entries')

    const responses = await Promise.all([
      sendAs('get', other.owner, path),
      sendAs('post', other.owner, path, { date: DAY, minutes: 5 }),
      sendAs('patch', other.owner, `${path}/${entry.id}`, { minutes: 5 }),
      sendAs('delete', other.owner, `${path}/${entry.id}`),
    ])

    expect(responses.map(({ status }) => status)).toEqual([404, 404, 404, 404])
    expect(await prisma.db.timeEntry.count({ where: { taskId: task.id } })).toBe(1)
  })

  test('answers 409 for a write in an archived project and still lists the entries', async () => {
    const { team, task } = await createScene()

    const entry = await log(team, team.owner, task.number, 30)

    await sendAs('post', team.owner, projectPath(team, `/${PROJECT_KEY}/archive`))

    const path = taskPath(team, task.number, '/time-entries')

    const created = await sendAs('post', team.owner, path, { date: DAY, minutes: 5 })
    const changed = await sendAs('patch', team.owner, `${path}/${entry.id}`, {
      minutes: 5,
    })
    const listed = await sendAs('get', team.owner, path)

    expect([created.status, changed.status, listed.status]).toEqual([409, 409, 200])
  })
})
