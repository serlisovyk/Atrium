import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  authResponseSchema,
  passwordResetLinkResponseSchema,
  sessionEndedEventSchema,
  SOCKET_DISCONNECT_REASON,
  SOCKET_EVENT,
} from '@atrium/shared'
import { PASSWORD } from '@tests/support/constants'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import { REGISTER_PATH } from '@tests/support/paths/auth'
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

const NEW_PASSWORD = 'battery staple correct'

const SERVER_DISCONNECT = 'io server disconnect'

const h = createRealtimeHarness(EMAIL_DOMAIN)

const { registerUser, connect } = h

let admin: { id: string; token: string }

beforeAll(async () => {
  await h.start()
  admin = await registerAdmin()
})

afterEach(h.disconnectAll)

afterAll(h.stop)

async function registerAdmin() {
  await resetRedisRateLimits()

  const response = await request(h.server)
    .post(REGISTER_PATH)
    .send({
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
  const first = await connect(user, h.secondApp)

  return {
    user,
    first,
    sockets: [first, await connect(user)],
    bystanderSocket: await connect(bystander),
  }
}

describe('a ban', () => {
  test('closes the sockets of the banned user on every instance and tells them why', async () => {
    const { user, first, sockets, bystanderSocket } = await openSockets()
    const ended = next(first, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closed = Promise.all(sockets.map(whenClosed))

    const response = await request(h.server)
      .post(`/api/v1/admin/users/${user.id}/ban`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ reason: 'Spam' })

    expect(response.status).toBe(200)
    expect(await ended).toEqual({ reason: SOCKET_DISCONNECT_REASON.SESSION_REVOKED })
    expect(await closed).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
    expect(bystanderSocket.connected).toBe(true)
  })

  test('closes nothing when the ban is refused', async () => {
    const { user, sockets } = await openSockets()
    const adminSocket = await connect(admin)

    const missing = await request(h.server)
      .post(`/api/v1/admin/users/${crypto.randomUUID()}/ban`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ reason: 'Spam' })

    const itself = await request(h.server)
      .post(`/api/v1/admin/users/${admin.id}/ban`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ reason: 'Spam' })

    const notAdmin = await request(h.server)
      .post(`/api/v1/admin/users/${user.id}/ban`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ reason: 'Spam' })

    expect([missing.status, itself.status, notAdmin.status]).toEqual([404, 400, 404])
    expect(await receivesNothing(adminSocket, 'disconnect')).toBe(true)
    expect(sockets.every((socket) => socket.connected)).toBe(true)
  })
})

describe('logging out everywhere', () => {
  test('closes every socket of the user and no other', async () => {
    const { user, sockets, bystanderSocket } = await openSockets()
    const closed = Promise.all(sockets.map(whenClosed))

    const response = await request(h.server)
      .post('/api/v1/account/logout-all')
      .set('Authorization', `Bearer ${user.token}`)

    expect(response.status).toBe(204)
    expect(await closed).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
    expect(bystanderSocket.connected).toBe(true)
  })

  test('closes nothing without a token', async () => {
    const { sockets } = await openSockets()

    const response = await request(h.server).post('/api/v1/account/logout-all')

    expect(response.status).toBe(401)
    expect(sockets.every((socket) => socket.connected)).toBe(true)
  })
})

describe('a password change', () => {
  function change(token: string, currentPassword: string) {
    return request(h.server)
      .post('/api/v1/account/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword, newPassword: NEW_PASSWORD })
  }

  test('closes the sockets of the user, the caller included: it reconnects after a refresh', async () => {
    const { user, sockets, bystanderSocket } = await openSockets()
    const closed = Promise.all(sockets.map(whenClosed))

    const response = await change(user.token, PASSWORD)

    expect(response.status).toBe(204)
    expect(await closed).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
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

describe('a password reset by link', () => {
  async function makeToken(userId: string) {
    const response = await request(h.server)
      .post(`/api/v1/admin/users/${userId}/reset-link`)
      .set('Authorization', `Bearer ${admin.token}`)

    return passwordResetLinkResponseSchema.parse(response.body).token
  }

  function reset(token: string) {
    return request(h.server)
      .post(`/api/v1/password-reset/${token}`)
      .send({ password: NEW_PASSWORD })
  }

  test('closes every socket of the user and no other', async () => {
    const { user, sockets, bystanderSocket } = await openSockets()
    const token = await makeToken(user.id)
    const closed = Promise.all(sockets.map(whenClosed))

    const response = await reset(token)

    expect(response.status).toBe(204)
    expect(await closed).toEqual([SERVER_DISCONNECT, SERVER_DISCONNECT])
    expect(bystanderSocket.connected).toBe(true)
  })

  test('closes nothing for an unknown link', async () => {
    const { sockets } = await openSockets()

    const response = await reset('unknown-token')

    expect(response.status).toBe(404)
    expect(sockets.every((socket) => socket.connected)).toBe(true)
  })
})
