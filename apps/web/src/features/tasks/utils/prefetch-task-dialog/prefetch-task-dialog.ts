import type { QueryClient } from '@tanstack/react-query'
import {
  taskFeedQueryOptions,
  taskLinksQueryOptions,
  taskTimeEntriesQueryOptions,
} from '../../queries'

export async function prefetchTaskDialog(
  queryClient: QueryClient,
  slug: string,
  key: string,
  number: number,
) {
  await Promise.allSettled([
    queryClient.infiniteQuery(taskFeedQueryOptions(slug, key, number)),
    queryClient.query(taskLinksQueryOptions(slug, key, number)),
    queryClient.infiniteQuery(taskTimeEntriesQueryOptions(slug, key, number)),
  ])
}
