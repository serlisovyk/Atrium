import { getRouteApi } from '@tanstack/react-router'

const workspaceRoute = getRouteApi('/_shell/workspaces/$slug')

export function useWorkspace() {
  return workspaceRoute.useLoaderData().workspace
}
