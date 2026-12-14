import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { useFocusPageOnNavigate, useReloadOnPreloadError } from '@app/hooks'
import { getPageHead } from '@app/utils/get-page-head'
import type { RouterContext } from '@app/types'
import { RealtimeConnection } from '@shared/realtime'

function RootRoute() {
  useReloadOnPreloadError()
  useFocusPageOnNavigate()

  return (
    <>
      <RealtimeConnection />
      <Outlet />
    </>
  )
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: ({ matches }) => getPageHead(matches),
  component: RootRoute,
})
