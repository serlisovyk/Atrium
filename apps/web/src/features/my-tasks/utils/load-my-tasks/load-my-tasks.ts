import type { QueryClient } from '@tanstack/react-query'
import { myTasksQueryOptions } from '../../queries'

export async function loadMyTasks(queryClient: QueryClient, slug: string) {
  try {
    await queryClient.query({ ...myTasksQueryOptions(slug), staleTime: 'static' })
  } catch {
    return
  }
}
