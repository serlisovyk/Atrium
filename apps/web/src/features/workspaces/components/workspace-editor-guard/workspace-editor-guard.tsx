import { Navigate } from '@tanstack/react-router'
import type { PropsWithChildren } from 'react'
import { ROUTES } from '@shared/config'
import { EDITOR_ROLES } from '../../constants'
import { useWorkspace } from '../../hooks'

export function WorkspaceEditorGuard({ children }: PropsWithChildren) {
  const { slug, role } = useWorkspace()

  const isEditor = EDITOR_ROLES.includes(role)

  if (!isEditor) return <Navigate to={ROUTES.WORKSPACE} params={{ slug }} replace />

  return children
}
