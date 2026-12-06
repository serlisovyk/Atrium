import type { QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@shared/session'
import { sessionQueryOptions } from '../../auth-query'

export async function readSession(queryClient: QueryClient) {
  const user = await queryClient.query(sessionQueryOptions)

  const { accessToken } = useAuthStore.getState()

  if (accessToken === null) return null

  return user
}
