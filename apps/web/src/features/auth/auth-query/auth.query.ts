import { queryOptions } from '@tanstack/react-query'
import { authService } from '../auth-service'

async function fetchSession() {
  try {
    const { user } = await authService.refresh()

    return user
  } catch {
    return null
  }
}

export const sessionQueryOptions = queryOptions({
  queryKey: ['session'],
  queryFn: fetchSession,
  staleTime: Infinity,
  retry: false,
})
