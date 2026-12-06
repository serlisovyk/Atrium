import { useNavigate, useParams } from '@tanstack/react-router'
import { useState } from 'react'
import { ROUTES } from '@shared/config'
import { useWorkspacesQuery } from '../../queries'

export function useWorkspaceSwitcher() {
  const navigate = useNavigate()
  const { slug } = useParams({ strict: false })

  const { workspaces } = useWorkspacesQuery()

  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const currentWorkspace = workspaces.find((workspace) => workspace.slug === slug)

  const openWorkspace = (workspaceSlug: string) => {
    void navigate({ to: ROUTES.WORKSPACE, params: { slug: workspaceSlug } })
  }

  const openCreate = () => setIsCreateOpen(true)

  const closeCreate = () => setIsCreateOpen(false)

  return {
    workspaces,
    currentWorkspace,
    isCreateOpen,
    openWorkspace,
    openCreate,
    closeCreate,
  }
}
