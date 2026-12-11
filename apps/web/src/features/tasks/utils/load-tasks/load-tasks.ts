import type { QueryClient } from '@tanstack/react-query'
import { tasksQueryOptions } from '../../queries'

export async function loadTasks(
  queryClient: QueryClient,
  slug: string,
  key: string,
) {
  try {
    await queryClient.query({
      ...tasksQueryOptions(slug, key),
      staleTime: 'static',
    })
  } catch {
    return
  }
}
