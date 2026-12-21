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
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  routesOf,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness(
  '@realtime-task-template-events-integration.test',
)

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

describe('task template events', () => {
  test('a created, renamed and deleted template reach the project room', async () => {
    const scene = await harness.createScene()
    const whenCreated = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_CREATED,
      taskTemplateEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).taskTemplates(), { name: 'Bug', titlePrefix: 'Bug:' })
      .set(TAB_ID_HEADER, TAB_ID)

    const createdEvent = await whenCreated
    const { template } = taskTemplateResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(createdEvent).toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      template,
    })

    const whenUpdated = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_UPDATED,
      taskTemplateEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).taskTemplates(template.id), { name: 'Defect' })

    expect(await whenUpdated).toMatchObject({
      originId: null,
      projectId: scene.projectId,
      template: { id: template.id, name: 'Defect' },
    })

    const whenDeleted = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_DELETED,
      taskTemplateDeletedEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).taskTemplates(template.id))
      .set(TAB_ID_HEADER, TAB_ID)

    expect(await whenDeleted).toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      templateId: template.id,
    })
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('another project of the workspace hears nothing', async () => {
    const scene = await harness.createScene()
    const other = await harness.createProject(scene.team, 'OTHR')
    const otherSocket = await harness.connect(scene.team.owner)

    await harness.joinProject(otherSocket, other.id)

    const silent = receivesNothing(otherSocket, ...ALL_EVENTS)
    const whenCreated = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_TEMPLATE_CREATED,
      taskTemplateEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).taskTemplates(), { name: 'Bug' })

    await whenCreated

    expect(await silent).toBe(true)
  })

  test('a refused template sends nothing', async () => {
    const scene = await harness.createScene()

    await harness.api.as(scene.team.owner).post(routesOf(scene).taskTemplates(), {
      name: 'Bug',
    })

    const silent = receivesNothing(scene.projectSocket, ...ALL_EVENTS)

    const duplicate = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).taskTemplates(), { name: 'BUG' })

    const missing = await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).taskTemplates('0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'))

    expect(duplicate.status).toBe(409)
    expect(missing.status).toBe(404)
    expect(await silent).toBe(true)
  })
})
