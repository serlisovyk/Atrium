import { afterEach, describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { accessTokenStore } from '../access-token'
import { apiClient } from './api-client'

afterEach(() => {
  accessTokenStore.set(null)
})

describe('apiClient', () => {
  test('sends the access token as a Bearer header', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}))

    accessTokenStore.set('token-1')
    await apiClient.get('/item')

    expect(fetchMock.mock.calls[0]?.[0].headers.get('Authorization')).toBe(
      'Bearer token-1',
    )
  })

  test('sends no Authorization header without a token', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({}))

    await apiClient.get('/item')

    expect(fetchMock.mock.calls[0]?.[0].headers.has('Authorization')).toBe(false)
  })
})
