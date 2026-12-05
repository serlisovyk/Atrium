import type { QueryClient } from '@tanstack/react-query'
import { createRouter, type RouterHistory } from '@tanstack/react-router'
import { queryClient } from './query-client'
import { routeTree } from './route-tree.gen'

export function createAppRouter(client: QueryClient, history?: RouterHistory) {
  return createRouter({ routeTree, history, context: { queryClient: client } })
}

export const router = createAppRouter(queryClient)
