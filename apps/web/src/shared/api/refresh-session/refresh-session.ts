import { authResponseSchema, type AuthResponse } from '@atrium/shared'
import axios from 'axios'
import { accessTokenStore } from '../access-token'
import { API_CONFIG, REFRESH_LOCK_NAME, REFRESH_URL } from '../constants'
import { sessionLostEmitter } from '../session-lost'

const refreshClient = axios.create(API_CONFIG)

let pendingRefresh: Promise<AuthResponse> | null = null

async function requestRefresh() {
  try {
    const { data } = await refreshClient.post<unknown>(REFRESH_URL)
    const authResponse = authResponseSchema.parse(data)

    accessTokenStore.set(authResponse.accessToken)

    return authResponse
  } catch (error) {
    accessTokenStore.set(null)
    sessionLostEmitter.emit()

    throw error
  }
}

export function refreshSession() {
  pendingRefresh ??= navigator.locks
    .request(REFRESH_LOCK_NAME, requestRefresh)
    .finally(() => {
      pendingRefresh = null
    })

  return pendingRefresh
}
