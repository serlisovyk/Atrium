import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  timeEntryDeletedEventSchema,
  timeEntryEventSchema,
  timeEntryResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  type Scene,
  routesOf,
} from '@tests/support/realtime/harness'

const { MEMBER } = WORKSPACE_ROLE

const harness = createRealtimeHarness('@realtime-time-entry-events-integration.test')

const { connect, joinProject, createProject, createScene, createTask, addMember } =
  harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

async function createSceneWithTask() {
  const scene = await createScene()

  return { scene, task: await createTask(scene) }
}

async function addEntry(scene: Scene, number: number) {
  const response = await harness.api
    .as(scene.team.owner)
    .post(routesOf(scene).task(number).timeEntries(), {
      date: '2026-12-11',
      minutes: 30,
    })

  return timeEntryResponseSchema.parse(response.body).entry
}

describe('time entry events', () => {
  test('a new entry reaches the project room with the tab that made it', async () => {
    const { scene, task } = await createSceneWithTask()

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      timeEntryEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .post(routesOf(scene).task(task.number).timeEntries(), {
        date: '2026-12-11',
        minutes: 90,
      })
      .set(TAB_ID_HEADER, TAB_ID)

    const event = await received

    expect(response.status).toBe(201)
    expect(event.originId).toBe(TAB_ID)
    expect(event.projectId).toBe(scene.projectId)
    expect(event.taskId).toBe(task.id)
    expect(event.entry).toEqual(timeEntryResponseSchema.parse(response.body).entry)
  })

  test('a changed entry reaches the room', async () => {
    const { scene, task } = await createSceneWithTask()

    const entry = await addEntry(scene, task.number)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TIME_ENTRY_UPDATED,
      timeEntryEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .patch(routesOf(scene).task(task.number).timeEntries(entry.id), {
        minutes: 45,
      })
      .set(TAB_ID_HEADER, TAB_ID)

    const event = await received

    expect(response.status).toBe(200)
    expect(event.originId).toBe(TAB_ID)
    expect(event.entry).toMatchObject({ id: entry.id, minutes: 45 })
  })

  test('a deleted entry reaches the room with the ids', async () => {
    const { scene, task } = await createSceneWithTask()

    const entry = await addEntry(scene, task.number)

    const received = next(
      scene.projectSocket,
      SOCKET_EVENT.TIME_ENTRY_DELETED,
      timeEntryDeletedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .delete(routesOf(scene).task(task.number).timeEntries(entry.id))
      .set(TAB_ID_HEADER, TAB_ID)

    const event = await received

    expect(response.status).toBe(204)
    expect(event).toEqual({
      originId: TAB_ID,
      projectId: scene.projectId,
      taskId: task.id,
      entryId: entry.id,
    })
  })

  test('an entry does not reach another project, another workspace or the workspace room', async () => {
    const { scene, task } = await createSceneWithTask()

    const otherProject = await createProject(scene.team, 'OTH')
    const sameWorkspace = await connect(scene.team.owner)
    await joinProject(sameWorkspace, otherProject.id)
    const foreign = await createScene()

    await addEntry(scene, task.number)

    expect(await receivesNothing(sameWorkspace, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(foreign.projectSocket, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(foreign.workspaceSocket, ...ALL_EVENTS)).toBe(true)
    expect(await receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)).toBe(true)
  })

  test('the same body and a failed request send nothing', async () => {
    const { scene, task } = await createSceneWithTask()

    const entry = await addEntry(scene, task.number)
    const member = await addMember(scene.team, MEMBER)

    const entries = routesOf(scene).task(task.number).timeEntries

    const same = await harness.api
      .as(scene.team.owner)
      .patch(entries(entry.id), { minutes: 30, date: '2026-12-11' })

    const foreignEdit = await harness.api
      .as(member)
      .patch(entries(entry.id), { minutes: 1 })

    const foreignDelete = await harness.api.as(member).delete(entries(entry.id))

    const empty = await harness.api.as(scene.team.owner).post(entries(), {
      date: '2026-12-11',
      minutes: 0,
    })

    const missing = await harness.api
      .as(scene.team.owner)
      .delete(entries(crypto.randomUUID()))

    expect(
      [same, foreignEdit, foreignDelete, empty, missing].map(({ status }) => status),
    ).toEqual([200, 403, 403, 400, 404])
    expect(await receivesNothing(scene.projectSocket, ...ALL_EVENTS)).toBe(true)
  })
})
