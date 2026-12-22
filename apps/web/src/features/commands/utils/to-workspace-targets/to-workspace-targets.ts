import type { Workspace } from '@atrium/shared'
import type { CommandTarget } from '../../types'

export function toWorkspaceTargets(
  workspaces: readonly Workspace[],
): CommandTarget[] {
  return workspaces.map(({ slug, name, iconUrl }) => ({
    id: slug,
    kind: 'workspace',
    name,
    isArchived: false,
    iconUrl,
  }))
}
