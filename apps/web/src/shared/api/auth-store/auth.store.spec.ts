import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from './auth.store'

afterEach(() => {
  useAuthStore.getState().clear()
})

describe('useAuthStore', () => {
  test('starts without an access token', () => {
    expect(useAuthStore.getState().accessToken).toBeNull()
  })

  test('keeps the access token it is given', () => {
    useAuthStore.getState().setAccessToken('token-1')

    expect(useAuthStore.getState().accessToken).toBe('token-1')
  })

  test('forgets the access token on clear', () => {
    useAuthStore.getState().setAccessToken('token-1')

    useAuthStore.getState().clear()

    expect(useAuthStore.getState().accessToken).toBeNull()
  })
})
