import { queryOptions } from '@tanstack/react-query'
import { applyAccountPreferences } from '@features/preferences'
import { SESSION_QUERY_KEY } from '@shared/session'
import { authService } from '../auth-service'

async function fetchSession() {
  try {
    const { user } = await authService.refresh()

    applyAccountPreferences(user)

    return user
  } catch {
    return null
  }
}

export const sessionQueryOptions = queryOptions({
  queryKey: SESSION_QUERY_KEY,
  queryFn: fetchSession,
  staleTime: Infinity,
  retry: false,
})
