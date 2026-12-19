import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  taskCommentDeletedEventSchema,
  taskCommentEventSchema,
  taskCommentResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  as,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  tasksUrl,
  type Scene,
} from '../../../support/realtime-events'

const { MEMBER } = WORKSPACE_ROLE

const h = createRealtimeHarness('@realtime-comment-events-integration.test')

const { connect, joinProject, createProject, createScene, createTask, addMember } = h

beforeAll(h.start)

afterEach(h.disconnectAll)

afterAll(h.stop)

function commentsUrl(scene: Scene, number: number, suffix = '') {
  return tasksUrl(scene, `/${number}/comments${suffix}`)
}

async function createSceneWithTask() {
  const scene = await createScene()

  return { scene, task: await createTask(scene) }
}

async function addComment(scene: Scene, number: number, body = 'Hello') {
  const response = await as(
    scene.team.owner,
    request(h.server).post(commentsUrl(scene, number)),
  ).send({ body })

  return taskCommentResponseSchema.parse(response.body).comment
}

describe('comment events', () => {
  test('a new comment reaches the project room with the tab that made it', async () => {
    const { scene, task } = await createSceneWithTask()

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.COMMENT_CREATED,
      taskCommentEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).post(commentsUrl(scene, task.number)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ body: 'Hello' })

    const event = await received

    expect(response.status).toBe(201)
    expect(event.originId).toBe(TAB_ID)
    expect(event.projectId).toBe(scene.projectId)
    expect(event.taskId).toBe(task.id)
    expect(event.comment).toEqual(
      taskCommentResponseSchema.parse(response.body).comment,
    )
  })

  test('a changed text reaches the room with the edited mark', async () => {
    const { scene, task } = await createSceneWithTask()

    const comment = await addComment(scene, task.number)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.COMMENT_UPDATED,
      taskCommentEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).patch(commentsUrl(scene, task.number, `/${comment.id}`)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ body: 'Hello again' })

    const event = await received

    expect(response.status).toBe(200)
    expect(event.originId).toBe(TAB_ID)
    expect(event.comment).toMatchObject({ id: comment.id, body: 'Hello again' })
    expect(event.comment.editedAt).not.toBeNull()
  })

  test('a deleted comment reaches the room with the ids', async () => {
    const { scene, task } = await createSceneWithTask()

    const comment = await addComment(scene, task.number)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.COMMENT_DELETED,
      taskCommentDeletedEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).delete(commentsUrl(scene, task.number, `/${comment.id}`)),
    ).set(TAB_ID_HEADER, TAB_ID)

    const event = await received

    expect(response.status).toBe(204)
    expect(event).toEqual({
      originId: TAB_ID,
      projectId: scene.projectId,
      taskId: task.id,
      commentId: comment.id,
    })
  })

  test('a comment does not reach another project, another workspace or the workspace room', async () => {
    const { scene, task } = await createSceneWithTask()

    const otherProject = await createProject(scene.team, 'OTH')
    const sameWorkspace = await connect(scene.team.owner)
    await joinProject(sameWorkspace, otherProject.id)
    const foreign = await createScene()

    await addComment(scene, task.number)

    expect(await receivesNothing(sameWorkspace, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(foreign.projectSocket, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(foreign.workspaceSocket, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('the same text and a failed request send nothing', async () => {
    const { scene, task } = await createSceneWithTask()

    const comment = await addComment(scene, task.number, 'Same')
    const member = await addMember(scene.team, MEMBER)

    const url = commentsUrl(scene, task.number)

    const same = await as(
      scene.team.owner,
      request(h.server).patch(`${url}/${comment.id}`),
    ).send({ body: 'Same' })

    const foreignEdit = await as(
      member,
      request(h.server).patch(`${url}/${comment.id}`),
    ).send({ body: 'Mine now' })

    const foreignDelete = await as(
      member,
      request(h.server).delete(`${url}/${comment.id}`),
    )

    const empty = await as(scene.team.owner, request(h.server).post(url)).send({
      body: '  ',
    })

    const missing = await as(
      scene.team.owner,
      request(h.server).delete(`${url}/${crypto.randomUUID()}`),
    )

    expect(
      [same, foreignEdit, foreignDelete, empty, missing].map((r) => r.status),
    ).toEqual([200, 403, 403, 400, 404])
    expect(await receivesNothing(scene.projectSocket, ...ALL_EVENTS)).toBe(true)
  })
})
