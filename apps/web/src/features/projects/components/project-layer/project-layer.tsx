import { Outlet } from '@tanstack/react-router'
import { useProjectRealtime } from '../../hooks'

export function ProjectLayer() {
  useProjectRealtime()

  return <Outlet />
}
