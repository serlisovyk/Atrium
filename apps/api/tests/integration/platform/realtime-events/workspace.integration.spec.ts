import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, TAB_ID_HEADER, workspaceEventSchema } from '@atrium/shared'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  ALL_EVENTS,
  createRealtimeHarness,
  next,
  receivesNothing,
  TAB_ID,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-workspace-events-integration.test')

const { createScene } = harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

describe('workspace events', () => {
  test('a renamed workspace reaches its room without a role', async () => {
    const { team, workspaceSocket } = await createScene()
    const foreign = await createScene()
    const quiet = receivesNothing(foreign.workspaceSocket, ...ALL_EVENTS)

    const received = next(
      workspaceSocket,
      SOCKET_EVENT.WORKSPACE_UPDATED,
      workspaceEventSchema.strict(),
    )

    await harness.api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).root, { name: 'Renamed' })
      .set(TAB_ID_HEADER, TAB_ID)

    const { originId, workspace } = await received

    expect(originId).toBe(TAB_ID)
    expect(workspace).toMatchObject({ id: team.id, name: 'Renamed' })
    expect(workspace).not.toHaveProperty('role')
    expect(await quiet).toBe(true)
  })
})
