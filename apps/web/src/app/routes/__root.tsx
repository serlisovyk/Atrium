import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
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
  component: RootRoute,
})
