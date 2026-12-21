import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  taskCommentResponseSchema,
  taskCommentsResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-comments-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createScene() {
  const team = await createTeam('Team')

  const project = await createProject(api, team, PROJECT_KEY, {
    name: 'Website',
  })

  const task = await createTask(api, team, team.owner, { title: 'Task' })

  return { team, project, task }
}

async function post(team: Team, session: Session, number: number, body: string) {
  const response = await api
    .as(session)
    .post(API_ROUTES.workspace(team.slug).project().task(number).comments(), {
      body,
    })

  return taskCommentResponseSchema.parse(response.body).comment
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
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

    const edited = await api
      .as(member)
      .patch(
        API_ROUTES.workspace(team.slug)
          .project()
          .task(task.number)
          .comments(first.id),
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

    const removeResponse = await api
      .as(admin)
      .delete(
        API_ROUTES.workspace(team.slug)
          .project()
          .task(task.number)
          .comments(first.id),
      )

    expect(removeResponse.status).toBe(204)

    const list = await api
      .as(member)
      .get(API_ROUTES.workspace(team.slug).project().task(task.number).comments())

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

    const response = await api
      .as(team.owner)
      .get(
        `${API_ROUTES.workspace(team.slug).project().task(task.number).comments()}?page=2&pageSize=2`,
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

    const removeResponse = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().tasks(task.number))

    const kept = await prisma.db.taskComment.count({ where: { id: comment.id } })

    const purged = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project().trash(task.number))

    expect(removeResponse.status).toBe(204)
    expect(kept).toBe(1)
    expect(purged.status).toBe(204)
    expect(await prisma.db.taskComment.count({ where: { id: comment.id } })).toBe(0)
  })

  test('answers 404 to another workspace on every route, and changes nothing', async () => {
    const { team, task } = await createScene()

    const other = await createTeam('Other')

    const comment = await post(team, team.owner, task.number, 'Private')

    const route = API_ROUTES.workspace(team.slug).project().task(task.number)

    const calls = [
      api.as(other.owner).get(route.comments()),
      api.as(other.owner).post(route.comments(), { body: 'Intruder' }),
      api.as(other.owner).patch(route.comments(comment.id), { body: 'Hacked' }),
      api.as(other.owner).delete(route.comments(comment.id)),
    ]

    for (const call of await Promise.all(calls)) expect(call.status).toBe(404)

    const row = await prisma.db.taskComment.findMany({ where: { taskId: task.id } })

    expect(row).toMatchObject([{ id: comment.id, body: 'Private', editedAt: null }])
  })

  test('answers 404 for a comment of another task through the path of this one', async () => {
    const { team, task } = await createScene()

    const second = taskResponseSchema.parse(
      (
        await api
          .as(team.owner)
          .post(API_ROUTES.workspace(team.slug).project().tasks(), {
            title: 'Second',
          })
      ).body,
    ).task

    const comment = await post(team, team.owner, second.number, 'Elsewhere')

    const response = await api
      .as(team.owner)
      .delete(
        API_ROUTES.workspace(team.slug)
          .project()
          .task(task.number)
          .comments(comment.id),
      )

    expect(response.status).toBe(404)
    expect(await prisma.db.taskComment.count({ where: { id: comment.id } })).toBe(1)
  })

  test('lets a guest comment in the project they were added to and nowhere else', async () => {
    const { team, task } = await createScene()

    const guest = await addMember(team, GUEST)

    const before = await api
      .as(guest)
      .post(API_ROUTES.workspace(team.slug).project().task(task.number).comments(), {
        body: 'Let me in',
      })

    expect(before.status).toBe(404)

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().guests(), {
        userId: guest.id,
      })

    const comment = await post(team, guest, task.number, 'Thanks')

    expect(comment.authorId).toBe(guest.id)

    const removeResponse = await api
      .as(guest)
      .delete(
        API_ROUTES.workspace(team.slug)
          .project()
          .task(task.number)
          .comments(comment.id),
      )

    expect(removeResponse.status).toBe(204)
  })

  test('answers 409 on every write into an archived project and still lists', async () => {
    const { team, task } = await createScene()

    const comment = await post(team, team.owner, task.number, 'Before')

    await api.as(team.owner).post(API_ROUTES.workspace(team.slug).project().archive)

    const route = API_ROUTES.workspace(team.slug).project().task(task.number)

    const writes = await Promise.all([
      api.as(team.owner).post(route.comments(), { body: 'After' }),
      api.as(team.owner).patch(route.comments(comment.id), { body: 'After' }),
      api.as(team.owner).delete(route.comments(comment.id)),
    ])

    for (const write of writes) expect(write.status).toBe(409)

    const list = await api.as(team.owner).get(route.comments())

    expect(list.status).toBe(200)
    expect(taskCommentsResponseSchema.parse(list.body).total).toBe(1)
  })
})
