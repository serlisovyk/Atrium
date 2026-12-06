import { Navigate } from '@tanstack/react-router'
import type { PropsWithChildren } from 'react'
import { ROUTES } from '@shared/config'
import { MANAGER_ROLES } from '../../constants'
import { useWorkspace } from '../../hooks'

export function WorkspaceManagerGuard({ children }: PropsWithChildren) {
  const { slug, role } = useWorkspace()

  const isManager = MANAGER_ROLES.includes(role)

  if (!isManager) return <Navigate to={ROUTES.WORKSPACE} params={{ slug }} replace />

  return children
}
