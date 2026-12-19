import request from 'supertest'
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
  as,
  createRealtimeHarness,
  labelsUrl,
  next,
  receivesNothing,
  TAB_ID,
  tasksUrl,
} from '../../../support/realtime-events'

const h = createRealtimeHarness('@realtime-label-events-integration.test')

beforeAll(h.start)

afterEach(h.disconnectAll)

afterAll(h.stop)

describe('label events', () => {
  test('a created, renamed and deleted label reach the project room', async () => {
    const scene = await h.createScene()
    const created = next(
      scene.projectSocket,
      SOCKET_EVENT.LABEL_CREATED,
      labelEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).post(labelsUrl(scene)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ name: 'bug', color: 'red' })

    const createdEvent = await created
    const { label } = labelResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(createdEvent).toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      label,
    })

    const updated = next(
      scene.projectSocket,
      SOCKET_EVENT.LABEL_UPDATED,
      labelEventSchema,
    )

    await as(
      scene.team.owner,
      request(h.server).patch(labelsUrl(scene, `/${label.id}`)),
    ).send({ name: 'defect' })

    expect((await updated).label).toMatchObject({ id: label.id, name: 'defect' })

    const deleted = next(
      scene.projectSocket,
      SOCKET_EVENT.LABEL_DELETED,
      labelDeletedEventSchema,
    )

    await as(
      scene.team.owner,
      request(h.server).delete(labelsUrl(scene, `/${label.id}`)),
    )

    expect(await deleted).toMatchObject({
      projectId: scene.projectId,
      labelId: label.id,
    })
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('setting the labels of a task sends one task:updated with them', async () => {
    const scene = await h.createScene()

    const created = await as(
      scene.team.owner,
      request(h.server).post(labelsUrl(scene)),
    ).send({ name: 'bug' })

    const { label } = labelResponseSchema.parse(created.body)
    const task = await h.createTask(scene)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_UPDATED,
      taskChangedEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).patch(tasksUrl(scene, `/${task.number}`)),
    ).send({ labelIds: [label.id] })

    expect(response.status).toBe(200)
    expect((await received).task).toMatchObject({
      id: task.id,
      labelIds: [label.id],
    })
  })

  test('a task created with labels sends one task:created carrying them', async () => {
    const scene = await h.createScene()

    const created = await as(
      scene.team.owner,
      request(h.server).post(labelsUrl(scene)),
    ).send({ name: 'bug' })

    const { label } = labelResponseSchema.parse(created.body)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_CREATED,
      taskChangedEventSchema,
    )

    const task = await h.createTask(scene, { labelIds: [label.id] })

    expect(task.labelIds).toEqual([label.id])
    expect((await received).task).toMatchObject({
      id: task.id,
      labelIds: [label.id],
    })
  })

  test('deleting a label that is on a task asks the room to resync, one that is not does not', async () => {
    const scene = await h.createScene()

    const attached = labelResponseSchema.parse(
      (
        await as(scene.team.owner, request(h.server).post(labelsUrl(scene))).send({
          name: 'attached',
        })
      ).body,
    ).label

    const free = labelResponseSchema.parse(
      (
        await as(scene.team.owner, request(h.server).post(labelsUrl(scene))).send({
          name: 'free',
        })
      ).body,
    ).label

    const task = await h.createTask(scene)

    await as(
      scene.team.owner,
      request(h.server).patch(tasksUrl(scene, `/${task.number}`)),
    ).send({ labelIds: [attached.id] })

    const silent = receivesNothing(scene.projectSocket, SOCKET_EVENT.PROJECT_RESYNC)

    await as(
      scene.team.owner,
      request(h.server).delete(labelsUrl(scene, `/${free.id}`)),
    )

    expect(await silent).toBe(true)

    const resync = next(
      scene.projectSocket,
      SOCKET_EVENT.PROJECT_RESYNC,
      projectResyncEventSchema,
    )

    await as(
      scene.team.owner,
      request(h.server).delete(labelsUrl(scene, `/${attached.id}`)),
    )

    expect((await resync).projectId).toBe(scene.projectId)
  })

  test('a refused label sends nothing', async () => {
    const scene = await h.createScene()

    await as(scene.team.owner, request(h.server).post(labelsUrl(scene))).send({
      name: 'bug',
    })

    const silent = receivesNothing(scene.projectSocket, ...ALL_EVENTS)

    const response = await as(
      scene.team.owner,
      request(h.server).post(labelsUrl(scene)),
    ).send({ name: 'BUG' })

    expect(response.status).toBe(409)
    expect(await silent).toBe(true)
  })
})
