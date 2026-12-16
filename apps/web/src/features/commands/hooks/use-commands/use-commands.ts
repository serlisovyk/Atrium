import { recordCommandUse } from '@shared/command-usage'
import { useSessionQuery } from '@features/auth'
import { useOpenProject } from '@features/projects'
import { useOpenWorkspace } from '@features/workspaces'
import { COMMAND_DEFINITIONS } from '../../constants'
import type { Command } from '../../types'
import { getCommandTargetKind, isCommandAvailable } from '../../utils'
import { useCommandRunners } from '../use-command-runners'

export function useCommands(): Command[] {
  const { user } = useSessionQuery()

  const workspace = useOpenWorkspace()
  const project = useOpenProject()
  const runners = useCommandRunners()

  if (!workspace) return []

  return COMMAND_DEFINITIONS.filter((definition) =>
    isCommandAvailable(definition, workspace.role),
  ).map((definition) => {
    const { id, icon, shortcutId } = definition

    return {
      id,
      icon,
      shortcutId,
      targetKind: getCommandTargetKind(definition, project),
      run: (targetId) => {
        if (user) recordCommandUse(user.id, id)

        runners[id](targetId)
      },
    }
  })
}
