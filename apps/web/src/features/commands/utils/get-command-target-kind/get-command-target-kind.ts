import type { Project } from '@atrium/shared'
import type { CommandDefinition, CommandTargetKind } from '../../types'

export function getCommandTargetKind(
  definition: Pick<CommandDefinition, 'id' | 'targetKind'>,
  project: Project | undefined,
): CommandTargetKind | undefined {
  if (definition.id !== 'newTask') return definition.targetKind

  if (project?.archivedAt === null) return undefined

  return 'activeProject'
}
