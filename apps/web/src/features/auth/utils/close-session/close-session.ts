import { matchQuery, type Query, type QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@shared/session'
import { sessionQueryOptions } from '../../auth-query'

function isUserQuery(query: Query) {
  return !matchQuery({ queryKey: sessionQueryOptions.queryKey }, query)
}

export function closeSession(queryClient: QueryClient) {
  useAuthStore.getState().clear()
  queryClient.removeQueries({ predicate: isUserQuery })
  queryClient.setQueryData(sessionQueryOptions.queryKey, null)
}
