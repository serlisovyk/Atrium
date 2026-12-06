import type { QueryClient } from '@tanstack/react-query'
import type { AuthResponse } from '@atrium/shared'
import { applyAccountPreferences } from '@features/preferences'
import { useAuthStore } from '@shared/session'
import { API_QUERY_KEYS } from '@shared/config'

export function openSession(queryClient: QueryClient, authResponse: AuthResponse) {
  const { accessToken, user } = authResponse

  useAuthStore.getState().setAccessToken(accessToken)
  queryClient.setQueryData(API_QUERY_KEYS.SESSION, user)
  applyAccountPreferences(user)
}
