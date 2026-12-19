import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  projectDeletedEventSchema,
  projectEventSchema,
  SOCKET_EVENT,
  TAB_ID_HEADER,
} from '@atrium/shared'
import {
  ALL_EVENTS,
  as,
  basePath,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
} from '../../../support/realtime-events'

const h = createRealtimeHarness('@realtime-project-events-integration.test')

const { connect, joinProject, createProject, createScene } = h

beforeAll(h.start)

afterEach(h.disconnectAll)

afterAll(h.stop)

describe('project events', () => {
  test('created, renamed, archived, restored and deleted projects reach the workspace room only', async () => {
    const scene = await createScene()
    const outsider = await connect(scene.team.owner)
    await joinProject(outsider, scene.projectId)
    const { team } = scene

    const created = next(
      scene.workspaceSocket,
      SOCKET_EVENT.PROJECT_CREATED,
      projectEventSchema,
    )
    const project = await createProject(team, 'NEW')

    expect((await created).project.key).toBe('NEW')

    const steps = [
      [SOCKET_EVENT.PROJECT_UPDATED, 'patch', '', { name: 'Renamed' }],
      [SOCKET_EVENT.PROJECT_ARCHIVED, 'post', '/archive', undefined],
      [SOCKET_EVENT.PROJECT_RESTORED, 'post', '/restore', undefined],
    ] as const

    for (const [event, method, suffix, body] of steps) {
      const received = next(scene.workspaceSocket, event, projectEventSchema)

      await as(
        team.owner,
        request(h.server)[method](`${basePath(team)}/projects/NEW${suffix}`),
      )
        .set(TAB_ID_HEADER, TAB_ID)
        .send(body)

      const payload = await received

      expect(payload.project.id).toBe(project.id)
      expect(payload.originId).toBe(TAB_ID)
    }

    const deleted = next(
      scene.workspaceSocket,
      SOCKET_EVENT.PROJECT_DELETED,
      projectDeletedEventSchema,
    )

    await as(
      team.owner,
      request(h.server).delete(`${basePath(team)}/projects/NEW`),
    ).send({
      key: 'NEW',
    })

    expect((await deleted).projectId).toBe(project.id)
    expect(await receivesNothing(outsider, ...ALL_EVENTS)).toBe(true)
  })

  test('archiving an archived project sends nothing', async () => {
    const scene = await createScene()
    const url = `${basePath(scene.team)}/projects/${scene.key}/archive`
    await as(scene.team.owner, request(h.server).post(url))
    const quiet = receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)

    await as(scene.team.owner, request(h.server).post(url))

    expect(await quiet).toBe(true)
  })

  test('another workspace hears nothing', async () => {
    const scene = await createScene()
    const foreign = await createScene()
    const quiet = receivesNothing(foreign.workspaceSocket, ...ALL_EVENTS)

    await createProject(scene.team, 'AAA')

    expect(await quiet).toBe(true)
  })
})
