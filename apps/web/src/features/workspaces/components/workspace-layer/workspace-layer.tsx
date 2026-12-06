import { Outlet } from '@tanstack/react-router'
import { useLeaveLostWorkspace } from '../../hooks'

export function WorkspaceLayer() {
  useLeaveLostWorkspace()

  return <Outlet />
}
