import type { QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@shared/api'
import { sessionQueryOptions } from '../../auth-query'

export function closeSession(queryClient: QueryClient) {
  useAuthStore.getState().clear()
  queryClient.setQueryData(sessionQueryOptions.queryKey, null)
}
