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
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  type Scene,
  routesOf,
} from '@tests/support/realtime/harness'

const { MEMBER } = WORKSPACE_ROLE

const harness = createRealtimeHarness('@realtime-comment-events-integration.test')

const { connect, joinProject, createProject, createScene, createTask, addMember } =
  harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

async function createSceneWithTask() {
  const scene = await createScene()

  return { scene, task: await createTask(scene) }
}

async function addComment(scene: Scene, number: number, body = 'Hello') {
  const response = await harness.api
    .as(scene.team.owner)
    .post(routesOf(scene).task(number).comments(), { body })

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

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).task(task.number).comments(), { body: 'Hello' })
      .set(TAB_ID_HEADER, TAB_ID)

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

    const response = await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).task(task.number).comments(comment.id), {
        body: 'Hello again',
      })
      .set(TAB_ID_HEADER, TAB_ID)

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

    const response = await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).task(task.number).comments(comment.id))
      .set(TAB_ID_HEADER, TAB_ID)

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

    const comments = routesOf(scene).task(task.number).comments

    const same = await harness.api
      .as(scene.team.owner)
      .patch(comments(comment.id), { body: 'Same' })

    const foreignEdit = await harness.api
      .as(member)
      .patch(comments(comment.id), { body: 'Mine now' })

    const foreignDelete = await harness.api.as(member).delete(comments(comment.id))

    const empty = await harness.api.as(scene.team.owner).post(comments(), {
      body: '  ',
    })

    const missing = await harness.api
      .as(scene.team.owner)
      .delete(comments(crypto.randomUUID()))

    expect(
      [same, foreignEdit, foreignDelete, empty, missing].map(({ status }) => status),
    ).toEqual([200, 403, 403, 400, 404])
    expect(await receivesNothing(scene.projectSocket, ...ALL_EVENTS)).toBe(true)
  })
})
