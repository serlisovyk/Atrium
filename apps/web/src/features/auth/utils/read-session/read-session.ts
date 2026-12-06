import type { QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@shared/session'
import { sessionQueryOptions } from '../../queries'

export async function readSession(queryClient: QueryClient) {
  const user = await queryClient.query(sessionQueryOptions)

  const { accessToken } = useAuthStore.getState()

  if (accessToken === null) return null

  return user
}
