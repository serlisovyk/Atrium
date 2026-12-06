import axios from 'axios'
import { authResponseSchema, type AuthResponse } from '@atrium/shared'
import { API_ROUTES } from '@shared/config'
import { useAuthStore } from '@shared/session'
import { API_CONFIG } from '../constants'

const refreshClient = axios.create(API_CONFIG)

let pendingRefresh: Promise<AuthResponse> | null = null

async function requestRefresh() {
  try {
    const { data } = await refreshClient.post<unknown>(API_ROUTES.REFRESH)
    const authResponse = authResponseSchema.parse(data)

    useAuthStore.getState().setAccessToken(authResponse.accessToken)

    return authResponse
  } catch (error) {
    useAuthStore.getState().clear()

    throw error
  }
}

export function refreshAccessToken() {
  pendingRefresh ??= requestRefresh().finally(() => {
    pendingRefresh = null
  })

  return pendingRefresh
}
