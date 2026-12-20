import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  labelResponseSchema,
  labelsResponseSchema,
  taskFeedResponseSchema,
  taskResponseSchema,
  tasksResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@labels-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectsPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

function labelsPath(team: Pick<Team, 'slug'>, key = PROJECT_KEY, suffix = '') {
  return projectsPath(team, `/${key}/labels${suffix}`)
}

function send(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  return request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

async function createProject(team: Team, key: string, body: object = {}) {
  const response = await send('post', team.owner, projectsPath(team), {
    name: `Project ${key}`,
    key,
    ...body,
  })

  expect(response.status).toBe(201)
}

function tasksPath(team: Pick<Team, 'slug'>, suffix = '') {
  return projectsPath(team, `/WEB/tasks${suffix}`)
}

async function addLabel(team: Team, name: string) {
  const response = await send('post', team.owner, labelsPath(team), { name })

  return labelResponseSchema.parse(response.body).label
}

async function addTask(team: Team, title: string) {
  const response = await send('post', team.owner, tasksPath(team), { title })

  return taskResponseSchema.parse(response.body).task
}

async function namesOf(team: Team, key = PROJECT_KEY) {
  const response = await send('get', team.owner, labelsPath(team, key))

  return labelsResponseSchema.parse(response.body).labels.map(({ name }) => name)
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the labels of a project on PostgreSQL', () => {
  test('creates, lists by name, renames and deletes a label', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await send('post', team.owner, labelsPath(team), {
      name: 'bug',
      color: 'red',
    })
    await send('post', team.owner, labelsPath(team), { name: 'Design' })
    await send('post', team.owner, labelsPath(team), { name: 'api' })

    expect(bug.status).toBe(201)
    expect(await namesOf(team)).toEqual(['api', 'bug', 'Design'])

    const { label } = labelResponseSchema.parse(bug.body)

    const renamed = await send(
      'patch',
      team.owner,
      labelsPath(team, PROJECT_KEY, `/${label.id}`),
      { name: 'Defect', color: 'orange' },
    )

    expect(renamed.status).toBe(200)
    expect(await namesOf(team)).toEqual(['api', 'Defect', 'Design'])

    const removed = await send(
      'delete',
      team.owner,
      labelsPath(team, PROJECT_KEY, `/${label.id}`),
    )

    expect(removed.status).toBe(204)
    expect(await namesOf(team)).toEqual(['api', 'Design'])
  })

  test('the unique index refuses a name that differs by case, 409 NAME_TAKEN', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)
    await send('post', team.owner, labelsPath(team), { name: 'Bug' })

    const response = await send('post', team.owner, labelsPath(team), {
      name: 'bUG',
    })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      name: 'NAME_TAKEN',
    })
    expect(await namesOf(team)).toEqual(['Bug'])
  })

  test('refuses a rename to the name of another label, and keeps another project free to use it', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)
    await createProject(team, 'OTH')

    await send('post', team.owner, labelsPath(team), { name: 'bug' })

    const design = await send('post', team.owner, labelsPath(team), {
      name: 'design',
    })

    const { label } = labelResponseSchema.parse(design.body)

    const clash = await send(
      'patch',
      team.owner,
      labelsPath(team, PROJECT_KEY, `/${label.id}`),
      { name: 'BUG' },
    )

    const other = await send('post', team.owner, labelsPath(team, 'OTH'), {
      name: 'bug',
    })

    expect(clash.status).toBe(409)
    expect(other.status).toBe(201)
    expect(await namesOf(team)).toEqual(['bug', 'design'])
  })

  test('a project created from another gets its labels, and the source keeps its own', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)
    await send('post', team.owner, labelsPath(team), { name: 'bug', color: 'red' })
    await send('post', team.owner, labelsPath(team), {
      name: 'Design',
      color: 'purple',
    })

    await createProject(team, 'NEW', { copyStatusesFrom: PROJECT_KEY })
    await createProject(team, 'BLK')

    const copied = await send('get', team.owner, labelsPath(team, 'NEW'))

    expect(labelsResponseSchema.parse(copied.body).labels).toMatchObject([
      { name: 'bug', color: 'red' },
      { name: 'Design', color: 'purple' },
    ])
    expect(await namesOf(team, PROJECT_KEY)).toEqual(['bug', 'Design'])
    expect(await namesOf(team, 'BLK')).toEqual([])
  })

  test('sets, replaces and clears the labels of a task', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const design = await addLabel(team, 'design')
    const task = await addTask(team, 'Task')

    const patch = (body: object) =>
      send('patch', team.owner, tasksPath(team, `/${task.number}`), body)

    const both = await patch({ labelIds: [design.id, bug.id, bug.id] })
    const one = await patch({ labelIds: [design.id] })
    const open = await send('get', team.owner, tasksPath(team, `/${task.number}`))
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

    await createProject(team, PROJECT_KEY)
    await createProject(team, 'OTH')

    const bug = await addLabel(team, 'bug')
    const foreign = await send('post', team.owner, labelsPath(team, 'OTH'), {
      name: 'foreign',
    })
    const task = await addTask(team, 'Task')

    const path = tasksPath(team, `/${task.number}`)

    await send('patch', team.owner, path, { labelIds: [bug.id] })

    const response = await send('patch', team.owner, path, {
      labelIds: [labelResponseSchema.parse(foreign.body).label.id],
    })

    const open = await send('get', team.owner, path)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([bug.id])
  })

  test('creates a task with its labels in one request, the feed holds only its creation', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const design = await addLabel(team, 'design')

    const created = await send('post', team.owner, tasksPath(team), {
      title: 'Fresh',
      labelIds: [design.id, bug.id, bug.id],
    })

    const { task } = taskResponseSchema.parse(created.body)

    const open = await send('get', team.owner, tasksPath(team, `/${task.number}`))
    const feed = await send(
      'get',
      team.owner,
      tasksPath(team, `/${task.number}/feed`),
    )

    const expected = [bug.id, design.id].toSorted()

    expect(created.status).toBe(201)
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

    await createProject(team, PROJECT_KEY)
    await createProject(team, 'OTH')

    const foreign = await send('post', team.owner, labelsPath(team, 'OTH'), {
      name: 'foreign',
    })

    const response = await send('post', team.owner, tasksPath(team), {
      title: 'Fresh',
      labelIds: [labelResponseSchema.parse(foreign.body).label.id],
    })

    const list = await send('get', team.owner, tasksPath(team))

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      labelIds: 'INVALID',
    })
    expect(tasksResponseSchema.parse(list.body).tasks).toEqual([])
  })

  test('deleting a label takes it off the tasks, and deleting a task keeps the label', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const design = await addLabel(team, 'design')
    const first = await addTask(team, 'First')
    const second = await addTask(team, 'Second')

    for (const task of [first, second]) {
      await send('patch', team.owner, tasksPath(team, `/${task.number}`), {
        labelIds: [bug.id, design.id],
      })
    }

    await send('delete', team.owner, tasksPath(team, `/${second.number}`))

    expect(await namesOf(team)).toEqual(['bug', 'design'])

    const removed = await send(
      'delete',
      team.owner,
      labelsPath(team, PROJECT_KEY, `/${bug.id}`),
    )

    const open = await send('get', team.owner, tasksPath(team, `/${first.number}`))

    expect(removed.status).toBe(204)
    expect(taskResponseSchema.parse(open.body).task.labelIds).toEqual([design.id])
    expect(await prisma.db.taskLabel.count({ where: { labelId: bug.id } })).toBe(0)
  })

  test('writes one labels_changed event and the feed resolves it, a deleted label dropped', async () => {
    const team = await createTeam()

    await createProject(team, PROJECT_KEY)

    const bug = await addLabel(team, 'bug')
    const design = await addLabel(team, 'design')
    const task = await addTask(team, 'Task')

    const same = [bug.id, design.id]

    await send('patch', team.owner, tasksPath(team, `/${task.number}`), {
      labelIds: same,
    })
    await send('patch', team.owner, tasksPath(team, `/${task.number}`), {
      labelIds: same.toReversed(),
    })

    const feedPath = tasksPath(team, `/${task.number}/feed`)

    const first = await send('get', team.owner, feedPath)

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

    await send('delete', team.owner, labelsPath(team, PROJECT_KEY, `/${bug.id}`))

    const second = await send('get', team.owner, feedPath)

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

    await createProject(team, PROJECT_KEY)
    await send('post', team.owner, labelsPath(team), { name: 'bug' })

    const project = await prisma.db.project.findFirstOrThrow({
      where: { workspaceId: team.id, key: PROJECT_KEY },
      select: { id: true },
    })

    const removed = await send('delete', team.owner, projectsPath(team, '/WEB'), {
      key: PROJECT_KEY,
    })

    expect(removed.status).toBe(204)
    expect(await prisma.db.label.count({ where: { projectId: project.id } })).toBe(0)
  })
})
