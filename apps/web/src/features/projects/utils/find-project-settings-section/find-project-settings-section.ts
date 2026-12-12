import type { WorkspaceRole } from '@atrium/shared'
import { getProjectSettingsSections } from '../get-project-settings-sections'

export function findProjectSettingsSection(
  role: WorkspaceRole,
  sectionId: string | undefined,
) {
  const sections = getProjectSettingsSections(role)

  if (sectionId === undefined) return sections[0]

  return sections.find(({ id }) => id === sectionId)
}
