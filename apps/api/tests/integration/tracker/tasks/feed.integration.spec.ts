import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  taskFeedResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-feed-integration.test'

const FIRST_MS = Date.UTC(2026, 11, 9, 10)

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function callAs(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  const call = request(server)[method](path).set('Authorization', `Bearer ${token}`)

  return body ? call.send(body) : call
}

function projectPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects/${PROJECT_KEY}${suffix}`
}

async function readFeed(team: Team, session: Session, query = '') {
  const response = await callAs(
    'get',
    session,
    projectPath(team, `/tasks/1/feed${query}`),
  )

  expect(response.status).toBe(200)

  return taskFeedResponseSchema.parse(response.body)
}

async function createScene() {
  const team = await createTeam('Team')

  const { project } = projectResponseSchema.parse(
    (
      await callAs('post', team.owner, WORKSPACES_PATH + `/${team.slug}/projects`, {
        name: 'Website',
        key: PROJECT_KEY,
      })
    ).body,
  )

  const { task } = taskResponseSchema.parse(
    (
      await callAs('post', team.owner, projectPath(team, '/tasks'), {
        title: 'Task',
      })
    ).body,
  )

  return { team, project, task }
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the feed of a task on PostgreSQL', () => {
  test('lists what the API wrote in time order, with the status and the person resolved', async () => {
    const { team, project, task } = await createScene()

    const member = await addMember(team, MEMBER)

    const done = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id, category: 'done' },
    })

    await callAs('patch', team.owner, projectPath(team, '/tasks/1'), {
      statusId: done.id,
    })
    await callAs('post', member, projectPath(team, '/tasks/1/comments'), {
      body: 'Finished',
    })
    await callAs('patch', team.owner, projectPath(team, '/tasks/1'), {
      assigneeId: member.id,
    })

    const { items, nextCursor } = await readFeed(team, team.owner)

    expect(nextCursor).toBeNull()
    expect(
      items.map((item) => (item.kind === 'event' ? item.type : item.kind)),
    ).toEqual(['assignee_changed', 'comment', 'status_changed', 'created'])
    expect(items[0]).toMatchObject({
      actor: { id: team.owner.id },
      before: { assigneeId: null, assignee: null },
      after: { assigneeId: member.id, assignee: { id: member.id } },
    })
    expect(items[2]).toMatchObject({
      before: { category: 'backlog', status: { id: task.statusId } },
      after: { category: 'done', status: { id: done.id, name: done.name } },
    })
  })

  test('walks events and comments of one moment page by page with no repeat', async () => {
    const { team, task } = await createScene()

    await prisma.db.taskEvent.deleteMany({ where: { taskId: task.id } })

    const createdAt = new Date(FIRST_MS)

    const events = await Promise.all(
      [0, 1, 2].map(() =>
        prisma.db.taskEvent.create({
          data: {
            taskId: task.id,
            actorId: team.owner.id,
            type: 'created',
            createdAt,
          },
        }),
      ),
    )

    const comments = await Promise.all(
      [0, 1, 2].map(() =>
        prisma.db.taskComment.create({
          data: {
            taskId: task.id,
            authorId: team.owner.id,
            body: 'Same',
            createdAt,
          },
        }),
      ),
    )

    const ids = [...events, ...comments]
      .map(({ id }) => id)
      .toSorted()
      .toReversed()

    const seen: string[] = []

    let query = '?limit=2'

    for (;;) {
      const page = await readFeed(team, team.owner, query)

      seen.push(...page.items.map(({ id }) => id))

      if (!page.nextCursor) break

      query = `?limit=2&cursor=${page.nextCursor}`
    }

    expect(seen).toEqual(ids)
  })

  test('names a person who left the workspace and answers null for a deleted status', async () => {
    const { team, project, task } = await createScene()

    const member = await addMember(team, MEMBER)

    const done = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id, category: 'done' },
    })

    await callAs('patch', team.owner, projectPath(team, '/tasks/1'), {
      assigneeId: member.id,
    })
    await callAs('patch', team.owner, projectPath(team, '/tasks/1'), {
      statusId: done.id,
    })
    await callAs('post', member, projectPath(team, '/tasks/1/comments'), {
      body: 'Bye',
    })

    await prisma.db.membership.deleteMany({
      where: { userId: member.id, workspaceId: team.id },
    })
    await prisma.db.task.update({
      where: { id: task.id },
      data: { statusId: done.id },
    })

    const dropped = await callAs(
      'delete',
      team.owner,
      projectPath(team, `/statuses/${task.statusId}`),
    )

    expect(dropped.status).toBe(204)

    const { items } = await readFeed(team, team.owner)

    expect(items[0]).toMatchObject({ kind: 'comment', author: { id: member.id } })
    expect(items[1]).toMatchObject({
      before: { category: 'backlog', status: null },
      after: { status: { id: done.id } },
    })
    expect(items[2]).toMatchObject({ after: { assignee: { id: member.id } } })
  })

  test('answers 404 to a member of another workspace', async () => {
    const { team } = await createScene()

    const outsider = await createTeam('Other')

    const response = await callAs(
      'get',
      outsider.owner,
      projectPath(team, '/tasks/1/feed'),
    )

    expect(response.status).toBe(404)
  })
})
