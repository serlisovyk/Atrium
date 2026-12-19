import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  timeEntryEventSchema,
  timerStartedEventSchema,
  timerStoppedEventSchema,
} from '@atrium/shared'
import {
  as,
  basePath,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  tasksUrl,
  type Scene,
} from '../../../support/realtime-events'

const h = createRealtimeHarness('@realtime-timer-events-integration.test')

const { connect, createScene, createTask } = h

const TIMER_EVENTS = [SOCKET_EVENT.TIMER_STARTED, SOCKET_EVENT.TIMER_STOPPED]

beforeAll(h.start)

afterEach(h.disconnectAll)

afterAll(h.stop)

function timerUrl(scene: Scene, number: number) {
  return tasksUrl(scene, `/${number}/timer`)
}

function startOn(scene: Scene, number: number) {
  return as(scene.team.owner, request(h.server).post(timerUrl(scene, number)))
    .set(TAB_ID_HEADER, TAB_ID)
    .send({ date: '2026-12-11' })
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

    await h.prisma.db.taskTimer.updateMany({
      where: { taskId: task.id },
      data: { startedAt: new Date(Date.now() - 5 * 60_000) },
    })

    const stopped = next(
      scene.workspaceSocket,
      SOCKET_EVENT.TIMER_STOPPED,
      timerStoppedEventSchema,
    )
    const created = next(
      scene.projectSocket,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      timeEntryEventSchema,
    )

    await as(scene.team.owner, request(h.server).post('/api/v1/timer/stop')).set(
      TAB_ID_HEADER,
      TAB_ID,
    )

    expect((await stopped).taskId).toBe(task.id)
    expect((await created).originId).toBe(TAB_ID)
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

    await as(scene.team.owner, request(h.server).post('/api/v1/timer/stop'))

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

    await as(
      scene.team.owner,
      request(h.server).delete(tasksUrl(scene, `/${task.number}`)),
    )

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

    const response = await as(
      scene.team.owner,
      request(h.server).delete(`${basePath(scene.team)}/projects/${scene.key}`),
    ).send({ key: scene.key })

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
