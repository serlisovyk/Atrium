import { matchQuery, type Query, type QueryClient } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { removeAllCommandUsage } from '@shared/command-usage'
import { removeAllDrafts } from '@shared/drafts'
import { removeAllFirstSteps } from '@shared/first-steps'
import { removeAllRecentTasks } from '@shared/recent-tasks'
import { useAuthStore } from '@shared/session'

function isUserQuery(query: Query) {
  return !matchQuery({ queryKey: API_QUERY_KEYS.SESSION }, query)
}

export function closeSession(queryClient: QueryClient) {
  useAuthStore.getState().clear()
  removeAllDrafts()
  removeAllRecentTasks()
  removeAllCommandUsage()
  removeAllFirstSteps()
  queryClient.removeQueries({ predicate: isUserQuery })
  queryClient.setQueryData(API_QUERY_KEYS.SESSION, null)
}
