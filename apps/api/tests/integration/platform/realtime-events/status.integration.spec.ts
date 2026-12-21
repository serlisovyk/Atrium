import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResyncEventSchema,
  SOCKET_EVENT,
  statusDeletedEventSchema,
  statusEventSchema,
  statusMovedEventSchema,
  TAB_ID_HEADER,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  routesOf,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-status-events-integration.test')

const { createScene, createTask, listStatuses } = harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

describe('status events', () => {
  test('a created, renamed and moved status reach the project room', async () => {
    const scene = await createScene()
    const whenCreated = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_CREATED,
      statusEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).statuses(), { name: 'Review', category: 'started' })
      .set(TAB_ID_HEADER, TAB_ID)

    const { status } = await whenCreated

    expect(response.status).toBe(201)
    expect(status.name).toBe('Review')

    const whenUpdated = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_UPDATED,
      statusEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).statuses(status.id), { name: 'QA' })

    expect((await whenUpdated).status.name).toBe('QA')

    const [first] = await listStatuses(scene)
    const whenMoved = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_MOVED,
      statusMovedEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).statusPosition(status.id), { afterId: first?.id })

    const event = await whenMoved

    expect(event.status.id).toBe(status.id)
    expect(event.afterId).toBe(first?.id)
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('a category change asks the room to resync', async () => {
    const scene = await createScene()
    const [first] = await listStatuses(scene)
    const resync = next(
      scene.projectSocket,
      SOCKET_EVENT.PROJECT_RESYNC,
      projectResyncEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).statuses(first?.id), { category: 'started' })

    expect((await resync).projectId).toBe(scene.projectId)
  })

  test('deleting a status with tasks sends status:deleted and a resync', async () => {
    const scene = await createScene()
    const statuses = await listStatuses(scene)
    const [from, to] = statuses
    await createTask(scene, { statusId: from?.id })
    const whenDeleted = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_DELETED,
      statusDeletedEventSchema,
    )
    const resync = next(
      scene.projectSocket,
      SOCKET_EVENT.PROJECT_RESYNC,
      projectResyncEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .delete(`${routesOf(scene).statuses(from?.id)}?moveTo=${to?.id}`)

    const event = await whenDeleted

    expect(response.status).toBe(204)
    expect(event).toMatchObject({ statusId: from?.id, moveTo: to?.id })
    expect((await resync).projectId).toBe(scene.projectId)
  })
})
