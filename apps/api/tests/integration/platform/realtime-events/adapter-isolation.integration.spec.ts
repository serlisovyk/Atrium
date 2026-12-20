import type { INestApplication } from '@nestjs/common'
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import { RealtimeGateway } from '@modules/platform/realtime/realtime.gateway'
import { toProjectRoom } from '@modules/platform/realtime/realtime.utils'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRealtimeHarness } from '@tests/support/realtime/harness'

const REDIS_DATABASE_COUNT = 16

const harness = createRealtimeHarness('@realtime-adapter-isolation-integration.test')

const { connect, joinProject, createScene } = harness

let otherApp: INestApplication

function toNextRedisDatabase(redisUrl: string): string {
  const url = new URL(redisUrl)
  const database = Number(url.pathname.slice(1))

  url.pathname = `/${(database + 1) % REDIS_DATABASE_COUNT}`

  return url.toString()
}

beforeAll(async () => {
  await harness.start()
  ;({ app: otherApp } = await createIntegrationApp({
    'redis.url': toNextRedisDatabase(process.env.REDIS_URL ?? ''),
  }))
})

afterEach(harness.disconnectAll)

afterAll(async () => {
  await harness.stop()
  await otherApp.close()
})

describe('the Socket.IO adapter of two Redis databases', () => {
  test('keeps their apps apart: a room lists the sockets of its own database only', async () => {
    const scene = await createScene()
    const stranger = await connect(scene.team.owner, otherApp)

    await joinProject(stranger, scene.projectId, otherApp)

    const { server } = harness.app.get(RealtimeGateway)
    const sockets = await server.in(toProjectRoom(scene.projectId)).fetchSockets()

    expect(sockets.map(({ id }) => id)).toEqual([scene.projectSocket.id])
  })
})
