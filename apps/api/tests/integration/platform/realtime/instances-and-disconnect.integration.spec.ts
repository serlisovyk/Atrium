import { type INestApplication } from '@nestjs/common'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  sessionEndedEventSchema,
  SOCKET_DISCONNECT_REASON,
  SOCKET_EVENT,
} from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRealtimeHarness } from '@tests/support/domain/realtime-sockets'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createProject } from '@tests/support/integration/tracker'
import { next, whenClosed } from '@tests/support/realtime/harness'

const EMAIL_DOMAIN = '@realtime-instances-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let secondApp: INestApplication

const {
  registerUser,
  createTeam,
  deleteTestData,
  connect,
  receive,
  joinProject,
  disconnectSockets,
} = createRealtimeHarness(
  () => app,
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  ;({ app: secondApp } = await createIntegrationApp())
})

afterEach(() => {
  vi.restoreAllMocks()
  disconnectSockets()
})

afterAll(async () => {
  await deleteTestData()
  await secondApp.close()
  await app.close()
})

describe('several API instances on one Redis', () => {
  test('delivers a send of one instance to a client of the other', async () => {
    const team = await createTeam()
    const project = await createProject(api, team, 'RED')
    const socket = await connect(team.owner.token)
    await joinProject(socket, project.id)

    const received = receive(socket, SOCKET_EVENT.PROJECT_RESYNC)
    secondApp.get(RealtimeService).publishResync(project.id)

    await expect(received).resolves.toEqual({
      originId: null,
      projectId: project.id,
    })
  })
})

describe('disconnectUser', () => {
  test('says why, then closes every socket of the user and no other', async () => {
    const user = await registerUser()
    const other = await registerUser()
    const first = await connect(user.token)
    const second = await connect(user.token)
    const otherSocket = await connect(other.token)

    const ended = next(first, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closeReasons = Promise.all([whenClosed(first), whenClosed(second)])

    app.get(RealtimeService).disconnectUser(user.id)

    expect(await ended).toEqual({
      reason: SOCKET_DISCONNECT_REASON.SESSION_REVOKED,
    })
    expect(await closeReasons).toEqual([
      'io server disconnect',
      'io server disconnect',
    ])
    expect(otherSocket.connected).toBe(true)
  })

  test('closes the sockets that are held by another API instance', async () => {
    const user = await registerUser()
    const socket = await connect(user.token, secondApp)

    const closeReason = whenClosed(socket)

    app.get(RealtimeService).disconnectUser(user.id)

    expect(await closeReason).toBe('io server disconnect')
  })
})

describe('GET /api/v1/health', () => {
  test('answers ok while the database and Redis are up', async () => {
    const response = await api.anonymous.get(API_ROUTES.health)

    expect(response.status).toBe(200)
  })
})
