import type { INestApplication } from '@nestjs/common'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { SESSION_BUS_EVENT } from '@shared/constants'
import {
  createTestApp,
  resetFakeRateLimits,
} from '@tests/support/app/create-test-app'
import { NEW_PASSWORD } from '@tests/support/constants'
import { registerAccount, startSession } from '@tests/support/domain/account'
import { validChange } from '@tests/support/domain/password-change'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  resetFakeRateLimits()
})

afterEach(() => vi.useRealTimers())

describe('POST /api/v1/account/password, session events on the bus', () => {
  afterEach(() => vi.restoreAllMocks())

  test('announces the end of the sessions and waits for the listeners', async () => {
    const { accessToken, user } = await startSession(api, () => registerAccount(api))

    const bus = spyOnBus(app)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, validChange())

    expect(response.status).toBe(204)
    expect(bus.sent(SESSION_BUS_EVENT.ENDED)).toEqual([{ userId: user.id }])
  })

  test('announces nothing when the current password is wrong', async () => {
    const { accessToken } = await startSession(api, () => registerAccount(api))

    const bus = spyOnBus(app)

    const response = await api
      .withToken(accessToken)
      .post(API_ROUTES.account.password, {
        currentPassword: 'not the password',
        newPassword: NEW_PASSWORD,
      })

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})
