import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  authResponseSchema,
  passwordResetLinkResponseSchema,
  sessionEndedEventSchema,
  SOCKET_DISCONNECT_REASON,
  SOCKET_EVENT,
} from '@atrium/shared'
import { PASSWORD, NEW_PASSWORD } from '@tests/support/constants'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import {
  createRealtimeHarness,
  next,
  receivesNothing,
  whenClosed,
} from '@tests/support/realtime/harness'

const EMAIL_DOMAIN = '@realtime-session-end-integration.test'

vi.hoisted(() => {
  vi.stubEnv('ADMIN_EMAILS', 'admin@realtime-session-end-integration.test')
})

const SERVER_DISCONNECT = 'io server disconnect'

const harness = createRealtimeHarness(EMAIL_DOMAIN)

const { registerUser, connect } = harness

let admin: { id: string; token: string }

beforeAll(async () => {
  await harness.start()
  admin = await registerAdmin()
})

afterEach(harness.disconnectAll)

afterAll(harness.stop)

async function registerAdmin() {
  await resetRedisRateLimits()

  const response = await harness.api.anonymous.post(API_ROUTES.auth.register, {
    email: `admin${EMAIL_DOMAIN}`,
    name: 'Server Admin',
    password: PASSWORD,
  })

  const { accessToken, user } = authResponseSchema.parse(response.body)

  return { id: user.id, token: accessToken }
}

async function openSockets() {
  const user = await registerUser()
  const bystander = await registerUser()
  const first = await connect(user, harness.secondApp)

  return {
    user,
    first,
    sockets: [first, await connect(user)],
    bystanderSocket: await connect(bystander),
  }
}

describe('sockets after a ban', () => {
  test('closes the sockets of the banned user on every instance and tells them why', async () => {
    const { user, first, sockets, bystanderSocket } = await openSockets()
    const ended = next(first, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closeReasons = Promise.all(sockets.map(whenClosed))

    const response = await harness.api
      .as(admin)
      .post(API_ROUTES.admin.banUser(user.id), { reason: 'Spam' })

    expect(response.status).toBe(200)
    expect(await ended).toEqual({ reason: SOCKET_DISCONNECT_REASON.SESSION_REVOKED })
    expect(await closeReasons).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
    expect(bystanderSocket.connected).toBe(true)
  })

  test('closes nothing when the ban is refused', async () => {
    const { user, sockets } = await openSockets()
    const adminSocket = await connect(admin)

    const missing = await harness.api
      .as(admin)
      .post(API_ROUTES.admin.banUser(crypto.randomUUID()), { reason: 'Spam' })

    const itself = await harness.api
      .as(admin)
      .post(API_ROUTES.admin.banUser(admin.id), { reason: 'Spam' })

    const notAdmin = await harness.api
      .as(user)
      .post(API_ROUTES.admin.banUser(user.id), { reason: 'Spam' })

    expect([missing.status, itself.status, notAdmin.status]).toEqual([404, 400, 404])
    expect(await receivesNothing(adminSocket, 'disconnect')).toBe(true)
    expect(sockets.every((socket) => socket.connected)).toBe(true)
  })
})

describe('sockets after logging out everywhere', () => {
  test('closes every socket of the user and no other', async () => {
    const { user, sockets, bystanderSocket } = await openSockets()
    const closeReasons = Promise.all(sockets.map(whenClosed))

    const response = await harness.api.as(user).post(API_ROUTES.account.logoutAll)

    expect(response.status).toBe(204)
    expect(await closeReasons).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
    expect(bystanderSocket.connected).toBe(true)
  })

  test('closes nothing without a token', async () => {
    const { sockets } = await openSockets()

    const response = await harness.api.anonymous.post(API_ROUTES.account.logoutAll)

    expect(response.status).toBe(401)
    expect(sockets.every((socket) => socket.connected)).toBe(true)
  })
})

describe('sockets after a password change', () => {
  function change(token: string, currentPassword: string) {
    return harness.api.withToken(token).post(API_ROUTES.account.password, {
      currentPassword,
      newPassword: NEW_PASSWORD,
    })
  }

  test('closes the sockets of the user, the caller included: it reconnects after a refresh', async () => {
    const { user, sockets, bystanderSocket } = await openSockets()
    const closeReasons = Promise.all(sockets.map(whenClosed))

    const response = await change(user.token, PASSWORD)

    expect(response.status).toBe(204)
    expect(await closeReasons).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
    expect(bystanderSocket.connected).toBe(true)
  })

  test('closes nothing when the current password is wrong', async () => {
    const { user, first, sockets } = await openSockets()

    const response = await change(user.token, 'not the password')

    expect(response.status).toBe(400)
    expect(await receivesNothing(first, 'disconnect')).toBe(true)
    expect(sockets.every((socket) => socket.connected)).toBe(true)
  })
})

describe('sockets after a password reset by link', () => {
  async function makeToken(userId: string) {
    const response = await harness.api
      .as(admin)
      .post(API_ROUTES.admin.resetLink(userId))

    return passwordResetLinkResponseSchema.parse(response.body).token
  }

  function reset(token: string) {
    return harness.api.anonymous.post(API_ROUTES.passwordReset(token), {
      password: NEW_PASSWORD,
    })
  }

  test('closes every socket of the user and no other', async () => {
    const { user, sockets, bystanderSocket } = await openSockets()
    const token = await makeToken(user.id)
    const closeReasons = Promise.all(sockets.map(whenClosed))

    const response = await reset(token)

    expect(response.status).toBe(204)
    expect(await closeReasons).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
    expect(bystanderSocket.connected).toBe(true)
  })

  test('closes nothing for an unknown link', async () => {
    const { sockets } = await openSockets()

    const response = await reset('unknown-token')

    expect(response.status).toBe(404)
    expect(sockets.every((socket) => socket.connected)).toBe(true)
  })
})
