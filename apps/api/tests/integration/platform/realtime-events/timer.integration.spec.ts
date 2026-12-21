import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  timeEntryEventSchema,
  timerStartedEventSchema,
  timerStoppedEventSchema,
} from '@atrium/shared'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  type Scene,
  routesOf,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-timer-events-integration.test')

const { connect, createScene, createTask } = harness

const TIMER_EVENTS = [SOCKET_EVENT.TIMER_STARTED, SOCKET_EVENT.TIMER_STOPPED]

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

function startOn(scene: Scene, number: number) {
  return harness.api
    .as(scene.team.owner)
    .post(routesOf(scene).task(number).timer, { date: '2026-12-11' })
    .set(TAB_ID_HEADER, TAB_ID)
}

describe('timer events', () => {
  test('a start reaches every tab of the person, with no tab id', async () => {
    const scene = await createScene()
    const task = await createTask(scene)
    const otherTab = await connect(scene.team.owner)

    const received = next(
      otherTab,
      SOCKET_EVENT.TIMER_STARTED,
      timerStartedEventSchema,
    )

    const response = await startOn(scene, task.number)

    const event = await received

    expect(response.status).toBe(200)
    expect(event).toEqual({ timer: response.body.timer })
    expect(event.timer.task.id).toBe(task.id)
  })

  test('a stop reaches the tabs with the entry, and the project room gets the entry', async () => {
    const scene = await createScene()
    const task = await createTask(scene)

    await startOn(scene, task.number)

    await harness.prisma.db.taskTimer.updateMany({
      where: { taskId: task.id },
      data: { startedAt: new Date(Date.now() - 5 * 60_000) },
    })

    const stopped = next(
      scene.workspaceSocket,
      SOCKET_EVENT.TIMER_STOPPED,
      timerStoppedEventSchema,
    )
    const whenCreated = next(
      scene.projectSocket,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      timeEntryEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .post(API_ROUTES.timer.stop)
      .set(TAB_ID_HEADER, TAB_ID)

    expect((await stopped).taskId).toBe(task.id)
    expect((await whenCreated).originId).toBe(TAB_ID)
  })

  test('a timer under a minute stops with a null entry and the project hears nothing', async () => {
    const scene = await createScene()
    const task = await createTask(scene)

    await startOn(scene, task.number)

    const stopped = next(
      scene.workspaceSocket,
      SOCKET_EVENT.TIMER_STOPPED,
      timerStoppedEventSchema,
    )
    const silent = receivesNothing(
      scene.projectSocket,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
    )

    await harness.api.as(scene.team.owner).post(API_ROUTES.timer.stop)

    expect(await stopped).toEqual({ taskId: task.id, entry: null })
    expect(await silent).toBe(true)
  })

  test('a deleted task tells the person that the timer is gone, with no entry', async () => {
    const scene = await createScene()
    const task = await createTask(scene)

    await startOn(scene, task.number)

    const stopped = next(
      scene.workspaceSocket,
      SOCKET_EVENT.TIMER_STOPPED,
      timerStoppedEventSchema,
    )

    await harness.api.as(scene.team.owner).delete(routesOf(scene).tasks(task.number))

    expect(await stopped).toEqual({ taskId: task.id, entry: null })
  })

  test('a deleted project tells the person that the timer is gone, with no entry', async () => {
    const scene = await createScene()
    const task = await createTask(scene)

    await startOn(scene, task.number)

    const stopped = next(
      scene.workspaceSocket,
      SOCKET_EVENT.TIMER_STOPPED,
      timerStoppedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .delete(API_ROUTES.workspace(scene.team.slug).project(scene.key).root, {
        key: scene.key,
      })

    expect(response.status).toBe(204)
    expect(await stopped).toEqual({ taskId: task.id, entry: null })
  })

  test('a timer does not reach another person', async () => {
    const scene = await createScene()
    const task = await createTask(scene)
    const foreign = await createScene()

    const silent = receivesNothing(foreign.workspaceSocket, ...TIMER_EVENTS)

    await startOn(scene, task.number)

    expect(await silent).toBe(true)
  })
})
