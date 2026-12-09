import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  labelDeletedEventSchema,
  labelEventSchema,
  labelResponseSchema,
  SOCKET_EVENT,
  TAB_ID_HEADER,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  as,
  createRealtimeHarness,
  labelsUrl,
  next,
  receivesNothing,
  TAB_ID,
} from '../../support/realtime-events'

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
