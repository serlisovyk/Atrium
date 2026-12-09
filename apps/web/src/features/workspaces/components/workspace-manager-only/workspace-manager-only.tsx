import type { PropsWithChildren } from 'react'
import { MANAGER_ROLES } from '../../constants'
import { useWorkspace } from '../../hooks'

export function WorkspaceManagerOnly({ children }: PropsWithChildren) {
  const { role } = useWorkspace()

  const isManager = MANAGER_ROLES.includes(role)

  if (!isManager) return

  return children
}
