import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  taskChangedEventSchema,
  taskLinksResponseSchema,
  taskResponseSchema,
} from '@atrium/shared'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  createRealtimeHarness,
  next,
  TAB_ID,
  routesOf,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-task-link-events-integration.test')

const { connect, joinProject, createProject, createScene, createTask } = harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

async function createTaskIn(scene: Parameters<typeof createTask>[0], key: string) {
  const response = await harness.api
    .as(scene.team.owner)
    .post(API_ROUTES.workspace(scene.team.slug).project(key).tasks(), {
      title: 'Blocked',
    })

  return taskResponseSchema.parse(response.body).task
}

describe('task link events', () => {
  test('a link refreshes both tasks, each in its own project, the blocked one flagged', async () => {
    const scene = await createScene()
    const other = await createProject(scene.team, 'OTH')
    const otherSocket = await connect(scene.team.owner)

    await joinProject(otherSocket, other.id)

    const blocker = await createTask(scene)
    const blocked = await createTaskIn(scene, 'OTH')

    const ownEvent = next(
      scene.projectSocket,
      SOCKET_EVENT.TASK_UPDATED,
      taskChangedEventSchema,
    )

    const otherEvent = next(
      otherSocket,
      SOCKET_EVENT.TASK_UPDATED,
      taskChangedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).task(blocker.number).links(), {
        type: 'blocks',
        taskKey: blocked.key,
      })
      .set(TAB_ID_HEADER, TAB_ID)

    const own = await ownEvent

    const foreign = await otherEvent

    expect(response.status).toBe(201)
    expect(own).toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      task: { id: blocker.id, isBlocked: false },
    })
    expect(foreign).toMatchObject({
      projectId: other.id,
      task: { id: blocked.id, isBlocked: true },
    })
  })

  test('removing the link refreshes both tasks again, the flag gone', async () => {
    const scene = await createScene()
    const blocker = await createTask(scene)
    const blocked = await createTask(scene)

    const createResponse = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).task(blocker.number).links(), {
        type: 'blocks',
        taskKey: blocked.key,
      })

    const linkId = taskLinksResponseSchema.parse(createResponse.body).links.blocks[0]
      ?.id

    const received = new Promise<number>((resolve) => {
      const flags: boolean[] = []

      scene.projectSocket.on(SOCKET_EVENT.TASK_UPDATED, (payload: unknown) => {
        flags.push(taskChangedEventSchema.parse(payload).task.isBlocked)

        if (flags.length === 2) resolve(flags.filter(Boolean).length)
      })
    })

    await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).task(blocker.number).links(linkId))

    expect(await received).toBe(0)
  })
})
