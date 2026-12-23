import { Outlet } from '@tanstack/react-router'
import { PictureWorkspaceContext } from '@shared/markdown'
import {
  useLeaveLostWorkspace,
  useWorkspace,
  useWorkspaceRealtime,
} from '../../hooks'

export function WorkspaceLayer() {
  const { slug } = useWorkspace()

  useLeaveLostWorkspace()
  useWorkspaceRealtime()

  return (
    <PictureWorkspaceContext value={slug}>
      <Outlet />
    </PictureWorkspaceContext>
  )
}
