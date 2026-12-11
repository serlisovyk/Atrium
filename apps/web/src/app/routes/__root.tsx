import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import type { RouterContext } from '@app/types'
import { RealtimeConnection } from '@shared/realtime'

function RootRoute() {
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
