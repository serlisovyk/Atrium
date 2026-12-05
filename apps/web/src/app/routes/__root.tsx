import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import type { RouterContext } from '@app/types'

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
})
