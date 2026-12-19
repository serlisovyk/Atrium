import request from 'supertest'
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
  as,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
  tasksUrl,
  type Scene,
} from '../../../support/realtime-events'

const { MEMBER } = WORKSPACE_ROLE

const h = createRealtimeHarness('@realtime-time-entry-events-integration.test')

const { connect, joinProject, createProject, createScene, createTask, addMember } = h

beforeAll(h.start)

afterEach(h.disconnectAll)

afterAll(h.stop)

function entriesUrl(scene: Scene, number: number, suffix = '') {
  return tasksUrl(scene, `/${number}/time-entries${suffix}`)
}

async function createSceneWithTask() {
  const scene = await createScene()

  return { scene, task: await createTask(scene) }
}

async function addEntry(scene: Scene, number: number) {
  const response = await as(
    scene.team.owner,
    request(h.server).post(entriesUrl(scene, number)),
  ).send({ date: '2026-12-11', minutes: 30 })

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

    const response = await as(
      scene.team.owner,
      request(h.server).post(entriesUrl(scene, task.number)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ date: '2026-12-11', minutes: 90 })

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

    const response = await as(
      scene.team.owner,
      request(h.server).patch(entriesUrl(scene, task.number, `/${entry.id}`)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ minutes: 45 })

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

    const response = await as(
      scene.team.owner,
      request(h.server).delete(entriesUrl(scene, task.number, `/${entry.id}`)),
    ).set(TAB_ID_HEADER, TAB_ID)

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

    const url = entriesUrl(scene, task.number)

    const same = await as(
      scene.team.owner,
      request(h.server).patch(`${url}/${entry.id}`),
    ).send({ minutes: 30, date: '2026-12-11' })

    const foreignEdit = await as(
      member,
      request(h.server).patch(`${url}/${entry.id}`),
    ).send({ minutes: 1 })

    const foreignDelete = await as(
      member,
      request(h.server).delete(`${url}/${entry.id}`),
    )

    const empty = await as(scene.team.owner, request(h.server).post(url)).send({
      date: '2026-12-11',
      minutes: 0,
    })

    const missing = await as(
      scene.team.owner,
      request(h.server).delete(`${url}/${crypto.randomUUID()}`),
    )

    expect(
      [same, foreignEdit, foreignDelete, empty, missing].map((r) => r.status),
    ).toEqual([200, 403, 403, 400, 404])
    expect(await receivesNothing(scene.projectSocket, ...ALL_EVENTS)).toBe(true)
  })
})
