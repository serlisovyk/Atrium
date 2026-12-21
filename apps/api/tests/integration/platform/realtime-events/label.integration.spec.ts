import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  labelDeletedEventSchema,
  labelEventSchema,
  labelResponseSchema,
  projectResyncEventSchema,
  SOCKET_EVENT,
  TAB_ID_HEADER,
  taskChangedEventSchema,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  routesOf,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-label-events-integration.test')

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

describe('label events', () => {
  test('a created, renamed and deleted label reach the project room', async () => {
    const scene = await harness.createScene()
    const whenCreated = next(
      scene.projectSocket,
      SOCKET_EVENT.LABEL_CREATED,
      labelEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).labels(), { name: 'bug', color: 'red' })
      .set(TAB_ID_HEADER, TAB_ID)

    const createdEvent = await whenCreated
    const { label } = labelResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(createdEvent).toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      label,
    })

    const whenUpdated = next(
      scene.projectSocket,
      SOCKET_EVENT.LABEL_UPDATED,
      labelEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).labels(label.id), { name: 'defect' })

    expect((await whenUpdated).label).toMatchObject({
      id: label.id,
      name: 'defect',
    })

    const whenDeleted = next(
      scene.projectSocket,
      SOCKET_EVENT.LABEL_DELETED,
      labelDeletedEventSchema,
    )

    await harness.api.as(scene.team.owner).delete(routesOf(scene).labels(label.id))

    expect(await whenDeleted).toMatchObject({
      projectId: scene.projectId,
      labelId: label.id,
    })
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('setting the labels of a task sends one task:updated with them', async () => {
    const scene = await harness.createScene()

    const createResponse = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).labels(), { name: 'bug' })

    const { label } = labelResponseSchema.parse(createResponse.body)
    const task = await harness.createTask(scene)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_UPDATED,
      taskChangedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).tasks(task.number), { labelIds: [label.id] })

    expect(response.status).toBe(200)
    expect((await received).task).toMatchObject({
      id: task.id,
      labelIds: [label.id],
    })
  })

  test('a task created with labels sends one task:created carrying them', async () => {
    const scene = await harness.createScene()

    const createResponse = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).labels(), { name: 'bug' })

    const { label } = labelResponseSchema.parse(createResponse.body)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_CREATED,
      taskChangedEventSchema,
    )

    const task = await harness.createTask(scene, { labelIds: [label.id] })

    expect(task.labelIds).toEqual([label.id])
    expect((await received).task).toMatchObject({
      id: task.id,
      labelIds: [label.id],
    })
  })

  test('deleting a label that is on a task asks the room to resync, one that is not does not', async () => {
    const scene = await harness.createScene()

    const attached = labelResponseSchema.parse(
      (
        await harness.api.as(scene.team.owner).post(routesOf(scene).labels(), {
          name: 'attached',
        })
      ).body,
    ).label

    const free = labelResponseSchema.parse(
      (
        await harness.api.as(scene.team.owner).post(routesOf(scene).labels(), {
          name: 'free',
        })
      ).body,
    ).label

    const task = await harness.createTask(scene)

    await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).tasks(task.number), { labelIds: [attached.id] })

    const silent = receivesNothing(scene.projectSocket, SOCKET_EVENT.PROJECT_RESYNC)

    await harness.api.as(scene.team.owner).delete(routesOf(scene).labels(free.id))

    expect(await silent).toBe(true)

    const resync = next(
      scene.projectSocket,
      SOCKET_EVENT.PROJECT_RESYNC,
      projectResyncEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).labels(attached.id))

    expect((await resync).projectId).toBe(scene.projectId)
  })

  test('a refused label sends nothing', async () => {
    const scene = await harness.createScene()

    await harness.api.as(scene.team.owner).post(routesOf(scene).labels(), {
      name: 'bug',
    })

    const silent = receivesNothing(scene.projectSocket, ...ALL_EVENTS)

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).labels(), { name: 'BUG' })

    expect(response.status).toBe(409)
    expect(await silent).toBe(true)
  })
})
