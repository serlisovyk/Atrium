import type { AuthResponse } from '@atrium/shared'
import type { QueryClient } from '@tanstack/react-query'
import { accessTokenStore } from '@shared/api'
import { sessionQueryOptions } from '../../auth-query'

export function openSession(queryClient: QueryClient, authResponse: AuthResponse) {
  const { accessToken, user } = authResponse

  accessTokenStore.set(accessToken)
  queryClient.setQueryData(sessionQueryOptions.queryKey, user)
}
