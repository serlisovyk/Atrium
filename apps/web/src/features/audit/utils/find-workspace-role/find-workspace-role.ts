import { WORKSPACE_ROLE } from '@atrium/shared'

export function findWorkspaceRole(value: string) {
  return Object.values(WORKSPACE_ROLE).find((role) => role === value)
}
