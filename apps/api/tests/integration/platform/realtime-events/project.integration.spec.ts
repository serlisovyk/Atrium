import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  projectDeletedEventSchema,
  projectEventSchema,
  SOCKET_EVENT,
  TAB_ID_HEADER,
} from '@atrium/shared'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  ALL_EVENTS,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-project-events-integration.test')

const { connect, joinProject, createProject, createScene } = harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

describe('project events', () => {
  test('created, renamed, archived, restored and deleted projects reach the workspace room only', async () => {
    const scene = await createScene()
    const outsider = await connect(scene.team.owner)
    await joinProject(outsider, scene.projectId)
    const { team } = scene

    const whenCreated = next(
      scene.workspaceSocket,
      SOCKET_EVENT.PROJECT_CREATED,
      projectEventSchema,
    )
    const project = await createProject(team, 'NEW')

    expect((await whenCreated).project.key).toBe('NEW')

    const routes = API_ROUTES.workspace(team.slug).project('NEW')

    const steps = [
      [SOCKET_EVENT.PROJECT_UPDATED, 'patch', routes.root, { name: 'Renamed' }],
      [SOCKET_EVENT.PROJECT_ARCHIVED, 'post', routes.archive, undefined],
      [SOCKET_EVENT.PROJECT_RESTORED, 'post', routes.restore, undefined],
    ] as const

    for (const [event, method, path, body] of steps) {
      const received = next(scene.workspaceSocket, event, projectEventSchema)

      await harness.api.as(team.owner)[method](path, body).set(TAB_ID_HEADER, TAB_ID)

      const payload = await received

      expect(payload.project.id).toBe(project.id)
      expect(payload.originId).toBe(TAB_ID)
    }

    const whenDeleted = next(
      scene.workspaceSocket,
      SOCKET_EVENT.PROJECT_DELETED,
      projectDeletedEventSchema,
    )

    await harness.api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).project('NEW').root, {
        key: 'NEW',
      })

    expect((await whenDeleted).projectId).toBe(project.id)
    expect(await receivesNothing(outsider, ...ALL_EVENTS)).toBe(true)
  })

  test('archiving an archived project sends nothing', async () => {
    const scene = await createScene()
    const url = API_ROUTES.workspace(scene.team.slug).project(scene.key).archive
    await harness.api.as(scene.team.owner).post(url)
    const quiet = receivesNothing(scene.workspaceSocket, ...ALL_EVENTS)

    await harness.api.as(scene.team.owner).post(url)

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
