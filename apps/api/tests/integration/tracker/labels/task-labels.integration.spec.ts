import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  labelResponseSchema,
  taskFeedResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { addLabel, labelNamesOf } from '@tests/support/domain/project-labels'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'

const EMAIL_DOMAIN = '@labels-task-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the labels of a project on PostgreSQL', () => {
  test('sets, replaces and clears the labels of a task', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(api, team, 'bug')
    const design = await addLabel(api, team, 'design')
    const task = await createTask(api, team, team.owner, { title: 'Task' })

    const patch = (body: object) =>
      api
        .as(team.owner)
        .patch(API_ROUTES.workspace(team.slug).project().tasks(task.number), body)

    const both = await patch({ labelIds: [design.id, bug.id, bug.id] })
    const one = await patch({ labelIds: [design.id] })
    const open = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().tasks(task.number))
    const none = await patch({ labelIds: [] })

    expect(taskResponseSchema.parse(both.body).task.labelIds).toEqual(
      [bug.id, design.id].toSorted(),
    )
    expect(taskResponseSchema.parse(one.body).task.labelIds).toEqual([design.id])
    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([design.id])
    expect(taskResponseSchema.parse(none.body).task.labelIds).toEqual([])
  })

  test('refuses a label of another project with 400 and keeps the old set', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await createProject(api, team, 'OTH')

    const bug = await addLabel(api, team, 'bug')
    const foreign = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project('OTH').labels(), {
        name: 'foreign',
      })
    const task = await createTask(api, team, team.owner, { title: 'Task' })

    const path = API_ROUTES.workspace(team.slug).project().tasks(task.number)

    await api.as(team.owner).patch(path, { labelIds: [bug.id] })

    const response = await api.as(team.owner).patch(path, {
      labelIds: [labelResponseSchema.parse(foreign.body).label.id],
    })

    const open = await api.as(team.owner).get(path)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([bug.id])
  })

  test('creates a task with its labels in one request, the feed holds only its creation', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(api, team, 'bug')
    const design = await addLabel(api, team, 'design')

    const createResponse = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().tasks(), {
        title: 'Fresh',
        labelIds: [design.id, bug.id, bug.id],
      })

    const { task } = taskResponseSchema.parse(createResponse.body)

    const open = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().tasks(task.number))
    const feed = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().task(task.number).feed)

    const expected = [bug.id, design.id].toSorted()

    expect(createResponse.status).toBe(201)
    expect(task.labelIds).toEqual(expected)
    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual(expected)
    expect(
      taskFeedResponseSchema
        .parse(feed.body)
        .items.map((item) => item.kind === 'event' && item.type),
    ).toEqual(['created'])
  })

  test('refuses a label of another project on create with 400 and creates no task', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await createProject(api, team, 'OTH')

    const foreign = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project('OTH').labels(), {
        name: 'foreign',
      })

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().tasks(), {
        title: 'Fresh',
        labelIds: [labelResponseSchema.parse(foreign.body).label.id],
      })

    const list = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().tasks())

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(tasksResponseSchema.parse(list.body).tasks).toEqual([])
  })

  test('deleting a label takes it off the tasks, and deleting a task keeps the label', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(api, team, 'bug')
    const design = await addLabel(api, team, 'design')
    const first = await createTask(api, team, team.owner, { title: 'First' })
    const second = await createTask(api, team, team.owner, { title: 'Second' })

    for (const task of [first, second]) {
      await api
        .as(team.owner)
        .patch(API_ROUTES.workspace(team.slug).project().tasks(task.number), {
          labelIds: [bug.id, design.id],
        })
    }

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().tasks(second.number))

    expect(await labelNamesOf(api, team)).toEqual(['bug', 'design'])

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().labels(bug.id))

    const open = await api
      .as(team.owner)
      .get(API_ROUTES.workspace(team.slug).project().tasks(first.number))

    expect(removeResponse.status).toBe(204)
    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([design.id])
    expect(await prisma.db.taskLabel.count({ where: { labelId: bug.id } })).toBe(0)
  })

  test('writes one labels_changed event and the feed resolves it, a deleted label dropped', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)

    const bug = await addLabel(api, team, 'bug')
    const design = await addLabel(api, team, 'design')
    const task = await createTask(api, team, team.owner, { title: 'Task' })

    const same = [bug.id, design.id]

    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().tasks(task.number), {
        labelIds: same,
      })
    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().tasks(task.number), {
        labelIds: same.toReversed(),
      })

    const feedPath = API_ROUTES.workspace(team.slug).project().task(task.number).feed

    const first = await api.as(team.owner).get(feedPath)

    const events = taskFeedResponseSchema
      .parse(first.body)
      .items.filter(
        (item) => item.kind === 'event' && item.type === 'labels_changed',
      )

    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      before: { labels: [] },
      after: { labels: expect.arrayContaining([bug, design]) as unknown },
    })

    await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().labels(bug.id))

    const second = await api.as(team.owner).get(feedPath)

    expect(
      taskFeedResponseSchema
        .parse(second.body)
        .items.find(
          (item) => item.kind === 'event' && item.type === 'labels_changed',
        ),
    ).toMatchObject({ after: { labels: [design] } })
  })

  test('the labels go with a deleted project', async () => {
    const team = await createTeam()

    await createProject(api, team, PROJECT_KEY)
    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().labels(), { name: 'bug' })

    const project = await prisma.db.project.findFirstOrThrow({
      where: { workspaceId: team.id, key: PROJECT_KEY },
      select: { id: true },
    })

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().root, {
        key: PROJECT_KEY,
      })

    expect(removeResponse.status).toBe(204)
    expect(await prisma.db.label.count({ where: { projectId: project.id } })).toBe(0)
  })
})
