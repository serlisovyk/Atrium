import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/api'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { sessionQueryOptions } from './auth.query'

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('sessionQueryOptions', () => {
  test('resolves to the user when the refresh succeeds', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    const user = await new QueryClient().query(sessionQueryOptions)

    expect(user).toEqual(AUTH_RESPONSE.user)
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
  })

  test('resolves to null when the refresh fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 401 }))

    const user = await new QueryClient().query(sessionQueryOptions)

    expect(user).toBeNull()
  })

  test('resolves to null when the answer fails its schema', async () => {
    stubFetchHandler(() => Response.json({ accessToken: 'fresh-token' }))

    const user = await new QueryClient().query(sessionQueryOptions)

    expect(user).toBeNull()
  })
})
