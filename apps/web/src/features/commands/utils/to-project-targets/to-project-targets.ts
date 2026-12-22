import type { Project } from '@atrium/shared'
import type { CommandTarget } from '../../types'

export function toProjectTargets(
  projects: readonly Project[],
  isActiveOnly: boolean,
): CommandTarget[] {
  const targets = projects.map(({ key, name, archivedAt, iconUrl }) => ({
    id: key,
    kind: 'project' as const,
    code: key,
    name,
    isArchived: archivedAt !== null,
    iconUrl,
  }))

  const active = targets.filter(({ isArchived }) => !isArchived)

  if (isActiveOnly) return active

  return [...active, ...targets.filter(({ isArchived }) => isArchived)]
}
