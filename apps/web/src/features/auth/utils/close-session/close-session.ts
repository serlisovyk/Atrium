import type { QueryClient } from '@tanstack/react-query'
import { accessTokenStore } from '@shared/api'
import { sessionQueryOptions } from '../../auth-query'

export function closeSession(queryClient: QueryClient) {
  accessTokenStore.set(null)
  queryClient.setQueryData(sessionQueryOptions.queryKey, null)
}
