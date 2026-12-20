import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  taskCommentResponseSchema,
  taskCommentsResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-comments-integration.test'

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
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

function commentsPath(team: Pick<Team, 'slug'>, number: number, suffix = '') {
  return projectPath(team, `/${PROJECT_KEY}/tasks/${number}/comments${suffix}`)
}

async function createScene() {
  const team = await createTeam('Team')

  const project = projectResponseSchema.parse(
    (
      await callAs('post', team.owner, projectPath(team), {
        name: 'Website',
        key: PROJECT_KEY,
      })
    ).body,
  ).project

  const task = taskResponseSchema.parse(
    (
      await callAs('post', team.owner, projectPath(team, `/${PROJECT_KEY}/tasks`), {
        title: 'Task',
      })
    ).body,
  ).task

  return { team, project, task }
}

async function post(team: Team, session: Session, number: number, body: string) {
  const response = await callAs('post', session, commentsPath(team, number), {
    body,
  })

  return taskCommentResponseSchema.parse(response.body).comment
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the comments of a task on PostgreSQL', () => {
  test('a member comments and edits, an admin deletes it, and the list follows', async () => {
    const { team, task } = await createScene()

    const member = await addMember(team, MEMBER)
    const admin = await addMember(team, ADMIN)

    const first = await post(team, member, task.number, 'First')
    const second = await post(team, team.owner, task.number, 'Second')

    const edited = await callAs(
      'patch',
      member,
      commentsPath(team, task.number, `/${first.id}`),
      {
        body: 'First, edited',
      },
    )

    expect(edited.status).toBe(200)
    expect(taskCommentResponseSchema.parse(edited.body).comment).toMatchObject({
      authorId: member.id,
      body: 'First, edited',
      createdAt: first.createdAt,
    })
    expect(
      taskCommentResponseSchema.parse(edited.body).comment.editedAt,
    ).not.toBeNull()

    const removed = await callAs(
      'delete',
      admin,
      commentsPath(team, task.number, `/${first.id}`),
    )

    expect(removed.status).toBe(204)

    const list = await callAs('get', member, commentsPath(team, task.number))

    expect(taskCommentsResponseSchema.parse(list.body)).toMatchObject({
      comments: [{ id: second.id, body: 'Second', editedAt: null }],
      total: 1,
    })
    expect(await prisma.db.taskComment.count({ where: { id: first.id } })).toBe(0)
  })

  test('pages the list from the oldest, in the order the comments were written', async () => {
    const { team, task } = await createScene()

    const bodies = ['a', 'b', 'c', 'd', 'e']

    for (const body of bodies) await post(team, team.owner, task.number, body)

    const response = await callAs(
      'get',
      team.owner,
      `${commentsPath(team, task.number)}?page=2&pageSize=2`,
    )

    expect(taskCommentsResponseSchema.parse(response.body)).toMatchObject({
      comments: [{ body: 'c' }, { body: 'd' }],
      total: 5,
      page: 2,
      pageSize: 2,
    })
  })

  test('keeps the comment with its author id after the author leaves the workspace', async () => {
    const { team, task } = await createScene()

    const member = await addMember(team, MEMBER)

    const comment = await post(team, member, task.number, 'I was here')

    await prisma.db.membership.deleteMany({
      where: { userId: member.id, workspaceId: team.id },
    })

    const row = await prisma.db.taskComment.findUnique({ where: { id: comment.id } })

    expect(row?.authorId).toBe(member.id)
  })

  test('deletes the comments with their task deleted for good', async () => {
    const { team, task } = await createScene()

    const comment = await post(team, team.owner, task.number, 'Gone soon')

    const removed = await callAs(
      'delete',
      team.owner,
      projectPath(team, `/${PROJECT_KEY}/tasks/${task.number}`),
    )

    const kept = await prisma.db.taskComment.count({ where: { id: comment.id } })

    const purged = await callAs(
      'delete',
      team.owner,
      projectPath(team, `/${PROJECT_KEY}/trash/${task.number}`),
    )

    expect(removed.status).toBe(204)
    expect(kept).toBe(1)
    expect(purged.status).toBe(204)
    expect(await prisma.db.taskComment.count({ where: { id: comment.id } })).toBe(0)
  })

  test('answers 404 to another workspace on every route, and changes nothing', async () => {
    const { team, task } = await createScene()

    const other = await createTeam('Other')

    const comment = await post(team, team.owner, task.number, 'Private')

    const path = commentsPath(team, task.number)

    const calls = [
      callAs('get', other.owner, path),
      callAs('post', other.owner, path, { body: 'Intruder' }),
      callAs('patch', other.owner, `${path}/${comment.id}`, { body: 'Hacked' }),
      callAs('delete', other.owner, `${path}/${comment.id}`),
    ]

    for (const call of await Promise.all(calls)) expect(call.status).toBe(404)

    const row = await prisma.db.taskComment.findMany({ where: { taskId: task.id } })

    expect(row).toMatchObject([{ id: comment.id, body: 'Private', editedAt: null }])
  })

  test('answers 404 for a comment of another task through the path of this one', async () => {
    const { team, task } = await createScene()

    const second = taskResponseSchema.parse(
      (
        await callAs(
          'post',
          team.owner,
          projectPath(team, `/${PROJECT_KEY}/tasks`),
          {
            title: 'Second',
          },
        )
      ).body,
    ).task

    const comment = await post(team, team.owner, second.number, 'Elsewhere')

    const response = await callAs(
      'delete',
      team.owner,
      commentsPath(team, task.number, `/${comment.id}`),
    )

    expect(response.status).toBe(404)
    expect(await prisma.db.taskComment.count({ where: { id: comment.id } })).toBe(1)
  })

  test('lets a guest comment in the project they were added to and nowhere else', async () => {
    const { team, task } = await createScene()

    const guest = await addMember(team, GUEST)

    const before = await callAs('post', guest, commentsPath(team, task.number), {
      body: 'Let me in',
    })

    expect(before.status).toBe(404)

    await callAs('post', team.owner, projectPath(team, `/${PROJECT_KEY}/guests`), {
      userId: guest.id,
    })

    const comment = await post(team, guest, task.number, 'Thanks')

    expect(comment.authorId).toBe(guest.id)

    const removed = await callAs(
      'delete',
      guest,
      commentsPath(team, task.number, `/${comment.id}`),
    )

    expect(removed.status).toBe(204)
  })

  test('answers 409 on every write into an archived project and still lists', async () => {
    const { team, task } = await createScene()

    const comment = await post(team, team.owner, task.number, 'Before')

    await callAs('post', team.owner, projectPath(team, `/${PROJECT_KEY}/archive`))

    const path = commentsPath(team, task.number)

    const writes = await Promise.all([
      callAs('post', team.owner, path, { body: 'After' }),
      callAs('patch', team.owner, `${path}/${comment.id}`, { body: 'After' }),
      callAs('delete', team.owner, `${path}/${comment.id}`),
    ])

    for (const write of writes) expect(write.status).toBe(409)

    const list = await callAs('get', team.owner, path)

    expect(list.status).toBe(200)
    expect(taskCommentsResponseSchema.parse(list.body).total).toBe(1)
  })
})
