import type { INestApplication } from '@nestjs/common'
import type request from 'supertest'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  projectWorkloadResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@workload-integration.test'

const NOW = new Date('2026-12-11T10:00:00.000Z')

interface SeededTask {
  assigneeId?: string
  estimateMinutes?: number
  dueDate?: string
  closedAt?: string
}

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createProjectWithDoneStatus(team: Team) {
  await createProject(api, team, PROJECT_KEY, { name: 'Website' })

  const response = await api
    .as(team.owner)
    .get(API_ROUTES.workspace(team.slug).project().statuses())

  const statuses = (
    response.body as { statuses: { id: string; category: string }[] }
  ).statuses

  const doneId = statuses.find(({ category }) => category === 'done')?.id

  return { doneId: doneId ?? '' }
}

async function seedTask(team: Team, task: SeededTask, statusId?: string) {
  const createResponse = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().tasks(), {
      title: 'Task',
    })

  const { id } = taskResponseSchema.parse(createResponse.body).task

  await prisma.db.task.update({
    where: { id },
    data: {
      assigneeId: task.assigneeId ?? null,
      estimateMinutes: task.estimateMinutes ?? null,
      dueDate: task.dueDate ? new Date(task.dueDate) : null,
      closedAt: task.closedAt ? new Date(task.closedAt) : null,
      ...(statusId && { statusId }),
    },
  })

  return id
}

async function workload(session: Session, team: Team, query = '') {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)

  const response = await api
    .as(session)
    .get(`${API_ROUTES.workspace(team.slug).project().workload}${query}`)

  vi.useRealTimers()

  return response
}

function readWorkload(response: request.Response) {
  expect(response.status).toBe(200)

  return projectWorkloadResponseSchema.parse(response.body).workload
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the workload by person of a project on PostgreSQL', () => {
  test('groups the tasks by assignee and the time by author, the unassigned tasks apart', async () => {
    const team = await createTeam()
    const admin = await addMember(team, WORKSPACE_ROLE.ADMIN)
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)
    const { doneId } = await createProjectWithDoneStatus(team)

    const first = await seedTask(team, {
      assigneeId: member.id,
      estimateMinutes: 60,
      dueDate: '2026-12-10',
    })

    await seedTask(team, {
      assigneeId: member.id,
      estimateMinutes: 90,
      dueDate: '2026-12-11',
    })
    await seedTask(team, { assigneeId: admin.id, estimateMinutes: 15 })
    await seedTask(team, { estimateMinutes: 45 })
    await seedTask(
      team,
      { assigneeId: member.id, closedAt: '2026-12-02T09:00:00.000Z' },
      doneId,
    )
    await seedTask(
      team,
      { assigneeId: member.id, closedAt: '2026-09-02T09:00:00.000Z' },
      doneId,
    )
    await seedTask(team, { closedAt: '2026-12-10T09:00:00.000Z' }, doneId)

    await prisma.db.timeEntry.createMany({
      data: [
        {
          taskId: first,
          authorId: member.id,
          date: new Date('2026-12-09'),
          minutes: 120,
        },
        {
          taskId: first,
          authorId: admin.id,
          date: new Date('2026-12-09'),
          minutes: 30,
        },
        {
          taskId: first,
          authorId: member.id,
          date: new Date('2026-10-18'),
          minutes: 500,
        },
      ],
    })

    const { people, unassigned } = readWorkload(await workload(team.owner, team))

    expect(people).toHaveLength(2)
    expect(people[0]).toMatchObject({
      userId: member.id,
      openTasks: 2,
      openEstimateMinutes: 150,
      overdueTasks: 1,
      closedTasks: 1,
      loggedMinutes: 120,
    })
    expect(people[1]).toMatchObject({
      userId: admin.id,
      openTasks: 1,
      openEstimateMinutes: 15,
      overdueTasks: 0,
      closedTasks: 0,
      loggedMinutes: 30,
    })
    expect(unassigned).toEqual({
      openTasks: 1,
      openEstimateMinutes: 45,
      overdueTasks: 0,
      closedTasks: 1,
    })
  })

  test('cuts the period by the days of the time zone', async () => {
    const team = await createTeam()
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)
    const { doneId } = await createProjectWithDoneStatus(team)

    await seedTask(
      team,
      { assigneeId: member.id, closedAt: '2026-12-06T21:30:00.000Z' },
      doneId,
    )
    await seedTask(
      team,
      { assigneeId: member.id, closedAt: '2026-12-06T22:30:00.000Z' },
      doneId,
    )

    const utc = readWorkload(await workload(team.owner, team, '?weeks=1'))
    const kyiv = readWorkload(
      await workload(team.owner, team, '?weeks=1&tz=Europe/Kyiv'),
    )

    expect(utc.people).toEqual([])
    expect(kyiv.people[0]?.closedTasks).toBe(1)
  })

  test('answers an empty project with no people and a zero unassigned row', async () => {
    const team = await createTeam()

    await createProjectWithDoneStatus(team)

    const { people, unassigned } = readWorkload(await workload(team.owner, team))

    expect(people).toEqual([])
    expect(unassigned.openTasks).toBe(0)
  })

  test('answers 404 to a member and a guest of the workspace and to a stranger', async () => {
    const team = await createTeam()
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)
    const stranger = await createTeam()

    await createProjectWithDoneStatus(team)

    for (const session of [member, guest, stranger.owner]) {
      const response = await workload(session, team)

      expect(response.status).toBe(404)
    }
  })
})
