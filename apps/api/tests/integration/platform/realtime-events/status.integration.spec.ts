import request from 'supertest'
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
  as,
  createRealtimeHarness,
  next,
  receivesNothing,
  statusesUrl,
  TAB_ID,
} from '../../../support/realtime-events'

const h = createRealtimeHarness('@realtime-status-events-integration.test')

const { createScene, createTask, listStatuses } = h

beforeAll(h.start)

afterEach(h.disconnectAll)

afterAll(h.stop)

describe('status events', () => {
  test('a created, renamed and moved status reach the project room', async () => {
    const scene = await createScene()
    const created = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_CREATED,
      statusEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).post(statusesUrl(scene)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ name: 'Review', category: 'started' })

    const { status } = await created

    expect(response.status).toBe(201)
    expect(status.name).toBe('Review')

    const updated = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_UPDATED,
      statusEventSchema,
    )

    await as(
      scene.team.owner,
      request(h.server).patch(statusesUrl(scene, `/${status.id}`)),
    ).send({ name: 'QA' })

    expect((await updated).status.name).toBe('QA')

    const [first] = await listStatuses(scene)
    const moved = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_MOVED,
      statusMovedEventSchema,
    )

    await as(
      scene.team.owner,
      request(h.server).patch(statusesUrl(scene, `/${status.id}/position`)),
    ).send({ afterId: first?.id })

    const event = await moved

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

    await as(
      scene.team.owner,
      request(h.server).patch(statusesUrl(scene, `/${first?.id}`)),
    ).send({ category: 'started' })

    expect((await resync).projectId).toBe(scene.projectId)
  })

  test('deleting a status with tasks sends status:deleted and a resync', async () => {
    const scene = await createScene()
    const statuses = await listStatuses(scene)
    const [from, to] = statuses
    await createTask(scene, { statusId: from?.id })
    const deleted = next(
      scene.projectSocket,
      SOCKET_EVENT.STATUS_DELETED,
      statusDeletedEventSchema,
    )
    const resync = next(
      scene.projectSocket,
      SOCKET_EVENT.PROJECT_RESYNC,
      projectResyncEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).delete(
        `${statusesUrl(scene, `/${from?.id}`)}?moveTo=${to?.id}`,
      ),
    )

    const event = await deleted

    expect(response.status).toBe(204)
    expect(event).toMatchObject({ statusId: from?.id, moveTo: to?.id })
    expect((await resync).projectId).toBe(scene.projectId)
  })
})
