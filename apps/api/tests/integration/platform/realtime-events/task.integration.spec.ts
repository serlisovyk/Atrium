import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  taskChangedEventSchema,
  taskDeletedEventSchema,
  taskMovedEventSchema,
  trashChangedEventSchema,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  routesOf,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-task-events-integration.test')

const { connect, joinProject, createProject, createScene, createTask } = harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

describe('task events', () => {
  test('an edit reaches the project room with the tab that made it', async () => {
    const scene = await createScene()
    const task = await createTask(scene)
    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_UPDATED,
      taskChangedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).tasks(task.number), { title: 'Renamed' })
      .set(TAB_ID_HEADER, TAB_ID)

    const event = await received

    expect(response.status).toBe(200)
    expect(event.originId).toBe(TAB_ID)
    expect(event.projectId).toBe(scene.projectId)
    expect(event.task).toMatchObject({ id: task.id, title: 'Renamed' })
  })

  test('a request without a valid tab id gives originId null', async () => {
    const scene = await createScene()
    const task = await createTask(scene)

    for (const header of [undefined, 'not-a-uuid']) {
      const received = next(
        scene.projectSocket,
        SOCKET_EVENT.TASK_UPDATED,
        taskChangedEventSchema,
      )
      const call = harness.api
        .as(scene.team.owner)
        .patch(routesOf(scene).tasks(task.number))

      if (header) void call.set(TAB_ID_HEADER, header)

      await call.send({ title: `By ${header ?? 'nobody'}` })

      expect((await received).originId).toBeNull()
    }
  })

  test('an edit does not reach another project, another workspace or the workspace room', async () => {
    const scene = await createScene()
    const otherProject = await createProject(scene.team, 'OTH')
    const sameWorkspace = await connect(scene.team.owner)
    await joinProject(sameWorkspace, otherProject.id)
    const foreign = await createScene()
    const task = await createTask(scene)

    await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).tasks(task.number), { title: 'Quiet' })

    expect(await receivesNothing(sameWorkspace, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(foreign.projectSocket, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(foreign.workspaceSocket, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('a created task reaches the room, and the second instance delivers it too', async () => {
    const scene = await createScene()
    const other = await connect(scene.team.owner, harness.secondApp)
    await joinProject(other, scene.projectId)
    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_CREATED,
      taskChangedEventSchema,
    )
    const receivedElsewhere = next(
      other,
      SOCKET_EVENT.TASK_CREATED,
      taskChangedEventSchema,
    )

    const task = await createTask(scene, { title: 'Fresh' })

    expect((await received).task.id).toBe(task.id)
    expect((await receivedElsewhere).task.id).toBe(task.id)
  })

  test('a move carries the neighbours it was asked for', async () => {
    const scene = await createScene()
    const first = await createTask(scene)
    const second = await createTask(scene)
    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_MOVED,
      taskMovedEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).task(second.number).move, {
        statusId: first.statusId,
        beforeId: null,
        afterId: first.id,
      })
      .set(TAB_ID_HEADER, TAB_ID)

    const event = await received

    expect(event.task.id).toBe(second.id)
    expect(event.beforeId).toBeNull()
    expect(event.afterId).toBe(first.id)
    expect(event.originId).toBe(TAB_ID)
  })

  test('a deleted task carries its id and the ids of its subtasks', async () => {
    const scene = await createScene()
    const parent = await createTask(scene)
    const child = await createTask(scene, { parentId: parent.id })
    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_DELETED,
      taskDeletedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).tasks(parent.number))

    const event = await received

    expect(response.status).toBe(204)
    expect(event.taskId).toBe(parent.id)
    expect(event.subtaskIds).toEqual([child.id])
  })

  test('a restored task reaches the project room with the task', async () => {
    const scene = await createScene()
    const task = await createTask(scene)

    await harness.api.as(scene.team.owner).delete(routesOf(scene).tasks(task.number))

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_RESTORED,
      taskChangedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).restoreTask(task.number))
      .set(TAB_ID_HEADER, TAB_ID)

    const event = await received

    expect(response.status).toBe(200)
    expect(event.originId).toBe(TAB_ID)
    expect(event.task).toMatchObject({ id: task.id })
  })

  test('deleting for good, and emptying the trash, send one trash:changed each', async () => {
    const scene = await createScene()
    const first = await createTask(scene)
    const second = await createTask(scene)

    for (const task of [first, second]) {
      await harness.api
        .as(scene.team.owner)
        .delete(routesOf(scene).tasks(task.number))
    }

    const afterOne = next(
      scene.projectSocket,
      SOCKET_EVENT.TRASH_CHANGED,
      trashChangedEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).trash(first.number))

    const afterAll = next(
      scene.projectSocket,
      SOCKET_EVENT.TRASH_CHANGED,
      trashChangedEventSchema,
    )

    await harness.api.as(scene.team.owner).delete(routesOf(scene).trash())

    expect((await afterOne).projectId).toBe(scene.projectId)
    expect((await afterAll).projectId).toBe(scene.projectId)
  })

  test('a subtask changes the progress of its parent, which gets its own task:updated', async () => {
    const scene = await createScene()
    const parent = await createTask(scene)
    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_UPDATED,
      taskChangedEventSchema,
    )

    await createTask(scene, { parentId: parent.id })

    const event = await received

    expect(event.task.id).toBe(parent.id)
    expect(event.task.subtaskProgress).toEqual({ done: 0, total: 1 })
  })

  test('a failed request sends nothing', async () => {
    const scene = await createScene()

    const response = await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).tasks(999), { title: 'Nope' })

    expect(response.status).toBe(404)
    expect(await receivesNothing(scene.projectSocket, ...ALL_EVENTS)).toBe(true)
  })
})
