import type { QueryClient } from '@tanstack/react-query'
import { createRouter, type RouterHistory } from '@tanstack/react-router'
import { RouteError } from './components/route-error'
import { TitleHost } from './components/title-host'
import { routeTree } from './route-tree.gen'
import { getPageViewTransition } from './utils/get-page-view-transition'

export function createAppRouter(queryClient: QueryClient, history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    defaultViewTransition: getPageViewTransition(),
    defaultErrorComponent: RouteError,
    InnerWrap: TitleHost,
  })
}
