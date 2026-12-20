import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  myTasksResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@my-tasks-integration.test'

const DAY_MS = 24 * 60 * 60 * 1000

let app: INestApplication
let prisma: PrismaService
let server: App
let queries: QueryCounter

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function sendAs(
  method: 'get' | 'post',
  { token }: Session,
  path: string,
  body?: object,
) {
  const call = request(server)[method](path).set('Authorization', `Bearer ${token}`)

  if (body) return call.send(body)

  return call
}

function projectsPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

async function createAssignedTask(
  team: Team,
  key: string,
  title: string,
  assignee: Session,
) {
  const response = await sendAs(
    'post',
    team.owner,
    projectsPath(team, `/${key}/tasks`),
    {
      title,
      assigneeId: assignee.id,
    },
  )

  expect(response.status).toBe(201)

  return taskResponseSchema.parse(response.body).task
}

async function closeTask(taskId: string, daysAgo: number) {
  const done = await prisma.db.task.findUniqueOrThrow({
    where: { id: taskId },
    select: { project: { select: { id: true } } },
  })

  const status = await prisma.db.status.findFirstOrThrow({
    where: { projectId: done.project.id, category: 'done' },
    select: { id: true },
  })

  await prisma.db.task.update({
    where: { id: taskId },
    data: {
      statusId: status.id,
      closedAt: new Date(Date.now() - daysAgo * DAY_MS),
    },
  })
}

async function readMyTasks(team: Team, session: Session) {
  const response = await sendAs(
    'get',
    session,
    `${WORKSPACES_PATH}/${team.slug}/my-tasks`,
  )

  expect(response.status).toBe(200)

  return myTasksResponseSchema.parse(response.body).tasks
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
  queries = await startQueryCounter()
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

describe('my tasks on PostgreSQL', () => {
  test('gives Anna her tasks of both projects and none of an archived one', async () => {
    const team = await createTeam()

    const anna = await addMember(team, MEMBER)

    const bob = await addMember(team, MEMBER)

    await createProject(server, team, PROJECT_KEY)
    await createProject(server, team, 'DIP')
    await createProject(server, team, 'OLD')

    const site = await createAssignedTask(team, PROJECT_KEY, 'Site', anna)

    const thesis = await createAssignedTask(team, 'DIP', 'Thesis', anna)

    await createAssignedTask(team, PROJECT_KEY, 'Bob only', bob)
    await createAssignedTask(team, 'OLD', 'Archived', anna)

    await sendAs('post', team.owner, projectsPath(team, '/OLD/archive'))

    const tasks = await readMyTasks(team, anna)

    expect(tasks.map(({ task }) => task.id).toSorted()).toEqual(
      [site.id, thesis.id].toSorted(),
    )
    expect(tasks.map(({ project }) => project.key).toSorted()).toEqual([
      'DIP',
      PROJECT_KEY,
    ])
    expect(tasks[0]?.status.category).toBe('backlog')
  })

  test('keeps a task closed 13 days ago and drops one closed 15 days ago', async () => {
    const team = await createTeam()

    const anna = await addMember(team, MEMBER)

    await createProject(server, team, PROJECT_KEY)

    const recent = await createAssignedTask(team, PROJECT_KEY, 'Recent', anna)

    const old = await createAssignedTask(team, PROJECT_KEY, 'Old', anna)

    await closeTask(recent.id, 13)
    await closeTask(old.id, 15)

    const tasks = await readMyTasks(team, anna)

    expect(tasks.map(({ task }) => task.id)).toEqual([recent.id])
  })

  test('gives a guest only the tasks of the projects they were added to', async () => {
    const team = await createTeam()

    const guest = await addMember(team, GUEST)

    await createProject(server, team, PROJECT_KEY)
    await createProject(server, team, 'DIP')

    await sendAs('post', team.owner, projectsPath(team, '/WEB/guests'), {
      userId: guest.id,
    })

    const visible = await createAssignedTask(team, PROJECT_KEY, 'Visible', guest)

    const tasks = await readMyTasks(team, guest)

    expect(tasks.map(({ task }) => task.id)).toEqual([visible.id])
  })

  test('reads in the same number of queries whatever the number of projects', async () => {
    const team = await createTeam()

    const anna = await addMember(team, MEMBER)

    await createProject(server, team, 'ONE')
    await createAssignedTask(team, 'ONE', 'First', anna)

    queries.reset()
    await readMyTasks(team, anna)

    const forOneProject = queries.count()

    await createProject(server, team, 'TWO')
    await createProject(server, team, 'THR')
    await createAssignedTask(team, 'TWO', 'Second', anna)
    await createAssignedTask(team, 'THR', 'Third', anna)

    queries.reset()

    const tasks = await readMyTasks(team, anna)

    expect(tasks).toHaveLength(3)
    expect(queries.count()).toBe(forOneProject)
  })

  test('answers 404 to someone who is not in the workspace', async () => {
    const team = await createTeam()

    const other = await createTeam()

    const response = await sendAs(
      'get',
      other.owner,
      `${WORKSPACES_PATH}/${team.slug}/my-tasks`,
    )

    expect(response.status).toBe(404)
  })
})
