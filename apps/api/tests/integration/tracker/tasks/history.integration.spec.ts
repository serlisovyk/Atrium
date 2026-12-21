import type { INestApplication } from '@nestjs/common'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { taskResponseSchema } from '@atrium/shared'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@task-history-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

function postTask(session: Session, team: Pick<Team, 'slug'>, title: string) {
  return api
    .as(session)
    .post(API_ROUTES.workspace(team.slug).project().tasks(), { title })
}

function eventsOf(taskId: string) {
  return prisma.db.taskEvent.findMany({
    where: { taskId },
    select: { type: true, actorId: true, before: true, after: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the task history on PostgreSQL', () => {
  test('a created task has one created event, with the JSON columns empty', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY, { name: 'Website' })

    const response = await postTask(team.owner, team, 'Plan')

    const { task } = taskResponseSchema.parse(response.body)

    const events = await eventsOf(task.id)

    expect(events).toEqual([
      { type: 'created', actorId: team.owner.id, before: null, after: null },
    ])
  })

  test('a task whose event cannot be written is not created, nor is its number spent', async () => {
    const team = await createTeam()

    const project = await createProject(api, team, PROJECT_KEY, {
      name: 'Website',
    })

    vi.spyOn(app.get(TaskHistoryService), 'record').mockRejectedValueOnce(
      new Error('the history is down'),
    )

    const failed = await postTask(team.owner, team, 'Lost')

    const retried = await postTask(team.owner, team, 'Kept')

    const tasks = await prisma.db.task.count({ where: { projectId: project.id } })

    const { taskCounter } = await prisma.db.project.findUniqueOrThrow({
      where: { id: project.id },
      select: { taskCounter: true },
    })

    expect(failed.status).toBe(500)
    expect(taskResponseSchema.parse(retried.body).task.key).toBe('WEB-1')
    expect(tasks).toBe(1)
    expect(taskCounter).toBe(1)
  })

  test('a change writes one event for each changed field and none when nothing changed', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY, { name: 'Website' })

    const { task } = taskResponseSchema.parse(
      (await postTask(team.owner, team, 'Plan')).body,
    )

    const patch = (body: object) =>
      api
        .as(team.owner)
        .patch(API_ROUTES.workspace(team.slug).project().tasks(1), body)

    const changed = await patch({
      title: 'Renamed',
      priority: 'high',
      dueDate: '2026-12-31',
      assigneeId: team.owner.id,
    })

    const repeated = await patch({ title: 'Renamed', priority: 'high' })

    const events = await eventsOf(task.id)

    expect(changed.status).toBe(200)
    expect(repeated.status).toBe(200)
    expect(events.map(({ type }) => type)).toEqual([
      'created',
      'assignee_changed',
      'priority_changed',
      'due_date_changed',
      'title_changed',
    ])
    expect(events.at(2)).toMatchObject({
      before: { priority: 'none' },
      after: { priority: 'high' },
    })
    expect(events.at(3)).toMatchObject({
      before: { dueDate: null },
      after: { dueDate: '2026-12-31' },
    })
  })

  test('a status change keeps the category of both statuses in the event', async () => {
    const team = await createTeam()

    const project = await createProject(api, team, PROJECT_KEY, {
      name: 'Website',
    })

    const { task } = taskResponseSchema.parse(
      (await postTask(team.owner, team, 'Plan')).body,
    )

    const done = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id, category: 'done' },
      select: { id: true },
    })

    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().tasks(1), {
        statusId: done.id,
      })

    const events = await eventsOf(task.id)

    expect(events.at(1)).toEqual({
      type: 'status_changed',
      actorId: team.owner.id,
      before: { statusId: task.statusId, category: 'backlog' },
      after: { statusId: done.id, category: 'done' },
    })
  })

  test('a change whose event cannot be written is not kept', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY, { name: 'Website' })

    const { task } = taskResponseSchema.parse(
      (await postTask(team.owner, team, 'Plan')).body,
    )

    vi.spyOn(app.get(TaskHistoryService), 'record').mockRejectedValueOnce(
      new Error('the history is down'),
    )

    const failed = await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().tasks(1), {
        title: 'Renamed',
      })

    const storedTask = await prisma.db.task.findUniqueOrThrow({
      where: { id: task.id },
      select: { title: true },
    })

    expect(failed.status).toBe(500)
    expect(storedTask.title).toBe('Plan')
    expect(await eventsOf(task.id)).toHaveLength(1)
  })

  test('a status deleted with moveTo writes a status event for every task that moved', async () => {
    const team = await createTeam()

    const project = await createProject(api, team, PROJECT_KEY, {
      name: 'Website',
    })

    const first = taskResponseSchema.parse(
      (await postTask(team.owner, team, 'First')).body,
    ).task

    const second = taskResponseSchema.parse(
      (await postTask(team.owner, team, 'Second')).body,
    ).task

    const done = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id, category: 'done' },
      select: { id: true },
    })

    const moveResponse = await api
      .as(team.owner)
      .delete(
        `${API_ROUTES.workspace(team.slug).project().statuses(first.statusId)}?moveTo=${done.id}`,
      )

    const expected = {
      type: 'status_changed',
      actorId: team.owner.id,
      before: { statusId: first.statusId, category: 'backlog' },
      after: { statusId: done.id, category: 'done' },
    }

    expect(moveResponse.status).toBe(204)
    expect(await eventsOf(first.id)).toEqual([
      expect.objectContaining({ type: 'created' }),
      expected,
    ])
    expect(await eventsOf(second.id)).toEqual([
      expect.objectContaining({ type: 'created' }),
      expected,
    ])
  })

  test('removing a guest from a project writes an assignee event for each of their tasks there', async () => {
    const team = await createTeam()

    const guest = await addMember(team, 'guest')

    await createProject(api, team, PROJECT_KEY, { name: 'Website' })

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().guests(), { userId: guest.id })

    const { task } = taskResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).project().tasks(), {
            title: 'Review',
            assigneeId: guest.id,
          })
      ).body,
    )

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().guests(guest.id))

    expect(removeResponse.status).toBe(204)
    expect(await eventsOf(task.id)).toEqual([
      expect.objectContaining({ type: 'created' }),
      {
        type: 'assignee_changed',
        actorId: team.owner.id,
        before: { assigneeId: guest.id },
        after: { assigneeId: null },
      },
    ])
  })

  test('a member who leaves the workspace is the actor of the cleared assignee', async () => {
    const team = await createTeam()

    const member = await addMember(team, 'member')

    await createProject(api, team, PROJECT_KEY, { name: 'Website' })

    const { task } = taskResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).project().tasks(), {
            title: 'Review',
            assigneeId: member.id,
          })
      ).body,
    )

    const left = await api
      .as(member)
      .delete(API_ROUTES.workspace(team.slug).members('me'))

    expect(left.status).toBe(204)
    expect(await eventsOf(task.id)).toEqual([
      expect.objectContaining({ type: 'created' }),
      {
        type: 'assignee_changed',
        actorId: member.id,
        before: { assigneeId: member.id },
        after: { assigneeId: null },
      },
    ])
  })

  test('deleting a task for good deletes its events', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY, { name: 'Website' })

    const response = await postTask(team.owner, team, 'Plan')

    const { task } = taskResponseSchema.parse(response.body)

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().tasks(1))

    const kept = await eventsOf(task.id)

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().trash(1))

    expect(kept.map(({ type }) => type)).toEqual(['created', 'deleted'])
    expect(await eventsOf(task.id)).toEqual([])
  })
})
