import { getRouteApi } from '@tanstack/react-router'

const workspaceRoute = getRouteApi('/_shell/w/$slug')

export function useWorkspace() {
  return workspaceRoute.useLoaderData().workspace
}
