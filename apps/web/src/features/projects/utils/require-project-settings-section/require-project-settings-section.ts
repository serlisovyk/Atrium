import { notFound } from '@tanstack/react-router'
import type { Workspace } from '@atrium/shared'
import type { ProjectSettingsSection } from '../../types'
import { findProjectSettingsSection } from '../find-project-settings-section'

export function requireProjectSettingsSection(
  workspace: Workspace | undefined,
  sectionId: string | undefined,
): ProjectSettingsSection {
  if (!workspace) throw notFound()

  const section = findProjectSettingsSection(workspace.role, sectionId)

  if (!section) throw notFound()

  return section
}
