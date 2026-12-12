import type { WorkspaceRole } from '@atrium/shared'
import { MANAGER_ROLES } from '@features/workspaces'
import { PROJECT_SETTINGS_SECTIONS } from '../../constants'

export function getProjectSettingsSections(role: WorkspaceRole) {
  const isManager = MANAGER_ROLES.includes(role)

  return PROJECT_SETTINGS_SECTIONS.filter(
    ({ isManagerOnly }) => isManager || !isManagerOnly,
  )
}
