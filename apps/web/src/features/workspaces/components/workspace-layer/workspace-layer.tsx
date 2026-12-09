import { Outlet } from '@tanstack/react-router'
import { useLeaveLostWorkspace, useWorkspaceRealtime } from '../../hooks'

export function WorkspaceLayer() {
  useLeaveLostWorkspace()
  useWorkspaceRealtime()

  return <Outlet />
}
