import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { projectResponseSchema, taskResponseSchema } from '@atrium/shared'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@task-history-integration.test'

const WEBSITE = { name: 'Website', key: PROJECT_KEY }

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectsPath(team: Pick<Team, 'slug'>) {
  return `${WORKSPACES_PATH}/${team.slug}/projects`
}

function tasksPath(team: Pick<Team, 'slug'>) {
  return `${projectsPath(team)}/WEB/tasks`
}

async function createProject({ token }: Session, team: Pick<Team, 'slug'>) {
  const response = await request(server)
    .post(projectsPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send(WEBSITE)

  return projectResponseSchema.parse(response.body).project
}

function createTask({ token }: Session, team: Pick<Team, 'slug'>, title: string) {
  return request(server)
    .post(tasksPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send({ title })
}

function eventsOf(taskId: string) {
  return prisma.db.taskEvent.findMany({
    where: { taskId },
    select: { type: true, actorId: true, before: true, after: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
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

    await createProject(team.owner, team)

    const response = await createTask(team.owner, team, 'Plan')

    const { task } = taskResponseSchema.parse(response.body)

    const events = await eventsOf(task.id)

    expect(events).toEqual([
      { type: 'created', actorId: team.owner.id, before: null, after: null },
    ])
  })

  test('a task whose event cannot be written is not created, nor is its number spent', async () => {
    const team = await createTeam()

    const project = await createProject(team.owner, team)

    vi.spyOn(app.get(TaskHistoryService), 'record').mockRejectedValueOnce(
      new Error('the history is down'),
    )

    const failed = await createTask(team.owner, team, 'Lost')

    const retried = await createTask(team.owner, team, 'Kept')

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

    await createProject(team.owner, team)

    const { task } = taskResponseSchema.parse(
      (await createTask(team.owner, team, 'Plan')).body,
    )

    const patch = (body: object) =>
      request(server)
        .patch(`${tasksPath(team)}/1`)
        .set('Authorization', `Bearer ${team.owner.token}`)
        .send(body)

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

    const project = await createProject(team.owner, team)

    const { task } = taskResponseSchema.parse(
      (await createTask(team.owner, team, 'Plan')).body,
    )

    const done = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id, category: 'done' },
      select: { id: true },
    })

    await request(server)
      .patch(`${tasksPath(team)}/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ statusId: done.id })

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

    await createProject(team.owner, team)

    const { task } = taskResponseSchema.parse(
      (await createTask(team.owner, team, 'Plan')).body,
    )

    vi.spyOn(app.get(TaskHistoryService), 'record').mockRejectedValueOnce(
      new Error('the history is down'),
    )

    const failed = await request(server)
      .patch(`${tasksPath(team)}/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'Renamed' })

    const stored = await prisma.db.task.findUniqueOrThrow({
      where: { id: task.id },
      select: { title: true },
    })

    expect(failed.status).toBe(500)
    expect(stored.title).toBe('Plan')
    expect(await eventsOf(task.id)).toHaveLength(1)
  })

  test('a status deleted with moveTo writes a status event for every task that moved', async () => {
    const team = await createTeam()

    const project = await createProject(team.owner, team)

    const first = taskResponseSchema.parse(
      (await createTask(team.owner, team, 'First')).body,
    ).task

    const second = taskResponseSchema.parse(
      (await createTask(team.owner, team, 'Second')).body,
    ).task

    const done = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id, category: 'done' },
      select: { id: true },
    })

    const moved = await request(server)
      .delete(
        `${projectsPath(team)}/WEB/statuses/${first.statusId}?moveTo=${done.id}`,
      )
      .set('Authorization', `Bearer ${team.owner.token}`)

    const expected = {
      type: 'status_changed',
      actorId: team.owner.id,
      before: { statusId: first.statusId, category: 'backlog' },
      after: { statusId: done.id, category: 'done' },
    }

    expect(moved.status).toBe(204)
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

    await createProject(team.owner, team)

    await request(server)
      .post(`${projectsPath(team)}/WEB/guests`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ userId: guest.id })

    const { task } = taskResponseSchema.parse(
      (
        await request(server)
          .post(tasksPath(team))
          .set('Authorization', `Bearer ${team.owner.token}`)
          .send({ title: 'Review', assigneeId: guest.id })
      ).body,
    )

    const removed = await request(server)
      .delete(`${projectsPath(team)}/WEB/guests/${guest.id}`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    expect(removed.status).toBe(204)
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

    await createProject(team.owner, team)

    const { task } = taskResponseSchema.parse(
      (
        await request(server)
          .post(tasksPath(team))
          .set('Authorization', `Bearer ${team.owner.token}`)
          .send({ title: 'Review', assigneeId: member.id })
      ).body,
    )

    const left = await request(server)
      .delete(`${WORKSPACES_PATH}/${team.slug}/members/me`)
      .set('Authorization', `Bearer ${member.token}`)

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

    await createProject(team.owner, team)

    const response = await createTask(team.owner, team, 'Plan')

    const { task } = taskResponseSchema.parse(response.body)

    await request(server)
      .delete(`${tasksPath(team)}/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const kept = await eventsOf(task.id)

    await request(server)
      .delete(`${tasksPath(team).replace(/\/tasks$/, '')}/trash/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    expect(kept.map(({ type }) => type)).toEqual(['created', 'deleted'])
    expect(await eventsOf(task.id)).toEqual([])
  })
})
