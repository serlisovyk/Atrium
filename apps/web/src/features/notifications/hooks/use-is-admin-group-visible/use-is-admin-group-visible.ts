import { MANAGER_ROLES, useWorkspacesQuery } from '@features/workspaces'

export function useIsAdminGroupVisible() {
  const { workspaces } = useWorkspacesQuery()

  return workspaces.some(({ role }) => MANAGER_ROLES.includes(role))
}
