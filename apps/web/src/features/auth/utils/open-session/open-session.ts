import type { QueryClient } from '@tanstack/react-query'
import type { AuthResponse } from '@atrium/shared'
import { applyAccountPreferences } from '@features/preferences'
import { useAuthStore } from '@shared/session'
import { sessionQueryOptions } from '../../auth-query'

export function openSession(queryClient: QueryClient, authResponse: AuthResponse) {
  const { accessToken, user } = authResponse

  useAuthStore.getState().setAccessToken(accessToken)
  queryClient.setQueryData(sessionQueryOptions.queryKey, user)
  applyAccountPreferences(user)
}
