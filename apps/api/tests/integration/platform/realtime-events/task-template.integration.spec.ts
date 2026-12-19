import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  taskTemplateDeletedEventSchema,
  taskTemplateEventSchema,
  taskTemplateResponseSchema,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  as,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  taskTemplatesUrl,
} from '../../../support/realtime-events'

const h = createRealtimeHarness('@realtime-task-template-events-integration.test')

beforeAll(h.start)

afterEach(h.disconnectAll)

afterAll(h.stop)

describe('task template events', () => {
  test('a created, renamed and deleted template reach the project room', async () => {
    const scene = await h.createScene()
    const created = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_CREATED,
      taskTemplateEventSchema,
    )

    const response = await as(
      scene.team.owner,
      request(h.server).post(taskTemplatesUrl(scene)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ name: 'Bug', titlePrefix: 'Bug:' })

    const createdEvent = await created
    const { template } = taskTemplateResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(createdEvent).toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      template,
    })

    const updated = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_UPDATED,
      taskTemplateEventSchema,
    )

    await as(
      scene.team.owner,
      request(h.server).patch(taskTemplatesUrl(scene, `/${template.id}`)),
    ).send({ name: 'Defect' })

    expect(await updated).toMatchObject({
      originId: null,
      projectId: scene.projectId,
      template: { id: template.id, name: 'Defect' },
    })

    const deleted = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_DELETED,
      taskTemplateDeletedEventSchema,
    )

    await as(
      scene.team.owner,
      request(h.server).delete(taskTemplatesUrl(scene, `/${template.id}`)),
    ).set(TAB_ID_HEADER, TAB_ID)

    expect(await deleted).toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      templateId: template.id,
    })
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('another project of the workspace hears nothing', async () => {
    const scene = await h.createScene()
    const other = await h.createProject(scene.team, 'OTHR')
    const otherSocket = await h.connect(scene.team.owner)

    await h.joinProject(otherSocket, other.id)

    const silent = receivesNothing(otherSocket, ...ALL_EVENTS)
    const created = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_CREATED,
      taskTemplateEventSchema,
    )

    await as(scene.team.owner, request(h.server).post(taskTemplatesUrl(scene))).send(
      { name: 'Bug' },
    )

    await created

    expect(await silent).toBe(true)
  })

  test('a refused template sends nothing', async () => {
    const scene = await h.createScene()

    await as(scene.team.owner, request(h.server).post(taskTemplatesUrl(scene))).send(
      {
        name: 'Bug',
      },
    )

    const silent = receivesNothing(scene.projectSocket, ...ALL_EVENTS)

    const duplicate = await as(
      scene.team.owner,
      request(h.server).post(taskTemplatesUrl(scene)),
    ).send({ name: 'BUG' })

    const missing = await as(
      scene.team.owner,
      request(h.server).delete(
        taskTemplatesUrl(scene, '/0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'),
      ),
    )

    expect(duplicate.status).toBe(409)
    expect(missing.status).toBe(404)
    expect(await silent).toBe(true)
  })
})
