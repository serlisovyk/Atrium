import { Logger, type INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  sessionEndedEventSchema,
  SOCKET_DISCONNECT_REASON,
  SOCKET_ERROR_CODE,
  SOCKET_EVENT,
} from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { getEnv } from '@common/config'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createRealtimeHarness, EVENT } from '@tests/support/domain/realtime-sockets'
import type { ApiClient } from '@tests/support/http/api-client'
import type { Session } from '@tests/support/integration/types'
import { next, whenClosed } from '@tests/support/realtime/harness'

const EMAIL_DOMAIN = '@realtime-handshake-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const {
  registerUser,
  deleteTestData,
  connect,
  connectError,
  receive,
  receivesNothing,
  sessionIdOf,
  openSocket,
  disconnectSockets,
} = createRealtimeHarness(
  () => app,
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterEach(() => {
  vi.restoreAllMocks()
  disconnectSockets()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the handshake', () => {
  test('connects a client with a fresh access token', async () => {
    const user = await registerUser()

    const socket = await connect(user.token)

    expect(socket.connected).toBe(true)
  })

  test('logs a connection and a disconnection at debug with the user id', async () => {
    const debug = vi.spyOn(Logger.prototype, 'debug').mockReturnValue()
    const user = await registerUser()

    const socket = await connect(user.token)

    await vi.waitFor(() => {
      expect(debug).toHaveBeenCalledWith({ userId: user.id }, 'Socket connected')
    })

    socket.disconnect()

    await vi.waitFor(() => {
      expect(debug).toHaveBeenCalledWith({ userId: user.id }, 'Socket disconnected')
    })
  })

  test('puts a connected client into its personal room', async () => {
    const user = await registerUser()
    const other = await registerUser()
    const socket = await connect(user.token)
    const otherSocket = await connect(other.token)
    const realtime = app.get(RealtimeService)

    const received = receive(socket)
    realtime.toUser(user.id, EVENT, { count: 1 })

    await expect(received).resolves.toEqual({ count: 1 })
    expect(await receivesNothing(otherSocket)).toBe(true)
  })

  test.each([
    ['no token', undefined],
    ['an empty token', ''],
    ['a garbage token', 'not.a.token'],
  ])('refuses %s with UNAUTHORIZED', async (_name, token) => {
    const error = await connectError({ token })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
    expect(error.data).toEqual({ code: SOCKET_ERROR_CODE.UNAUTHORIZED })
  })

  test('refuses an expired access token', async () => {
    const user = await registerUser()
    const expired = app
      .get(JwtService, { strict: false })
      .sign({ sub: user.id, sid: sessionIdOf(user.token) }, { expiresIn: -10 })

    const error = await connectError({ token: expired })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
  })

  test('refuses a token whose session is closed', async () => {
    const user = await registerUser()
    await prisma.db.refreshToken.deleteMany({ where: { userId: user.id } })

    const error = await connectError({ token: user.token })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
  })

  test('refuses a banned user', async () => {
    const user = await registerUser()
    await prisma.db.user.update({
      where: { id: user.id },
      data: { bannedAt: new Date(), banReason: 'test' },
    })

    const error = await connectError({ token: user.token })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
  })

  test.each([[{ token: 42 }], [{ token: { value: 'x' } }], [{}]])(
    'refuses the auth %j',
    async (auth) => {
      const error = await connectError(auth)

      expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
    },
  )
})

describe('the expiry of the access token', () => {
  function signFor(user: Session, expiresIn: number) {
    return app
      .get(JwtService, { strict: false })
      .sign({ sub: user.id, sid: sessionIdOf(user.token) }, { expiresIn })
  }

  test('says why and closes the socket when its token expires', async () => {
    const user = await registerUser()
    const socket = await connect(signFor(user, 1))

    const ended = next(socket, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closeReason = whenClosed(socket)

    expect(await ended).toEqual({ reason: SOCKET_DISCONNECT_REASON.TOKEN_EXPIRED })
    expect(await closeReason).toBe('io server disconnect')
  })

  test('ends at once the socket of a token without an expiry', async () => {
    const user = await registerUser()
    const secret = getEnv(app.get(ConfigService), 'auth.jwtAccessSecret')

    const token = new JwtService({ secret }).sign({
      sub: user.id,
      sid: sessionIdOf(user.token),
    })

    const socket = await openSocket({ token })

    const ended = next(socket, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closeReason = whenClosed(socket)

    expect(await ended).toEqual({ reason: SOCKET_DISCONNECT_REASON.TOKEN_EXPIRED })
    expect(await closeReason).toBe('io server disconnect')
  })

  test('leaves a socket with a token that is still valid', async () => {
    const user = await registerUser()
    const validSocket = await connect(signFor(user, 60))
    const expiringSocket = await connect(signFor(user, 1))

    expect(await whenClosed(expiringSocket)).toBe('io server disconnect')
    expect(validSocket.connected).toBe(true)
  })
})
