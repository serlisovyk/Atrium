import { useOpenProject } from '@features/projects'
import { useOpenWorkspace } from '@features/workspaces'
import { SHORTCUTS } from '../../constants'
import { getShortcutVisibility } from '../../utils'

export function useAvailableShortcuts() {
  const workspace = useOpenWorkspace()
  const project = useOpenProject()

  return SHORTCUTS.filter(
    (shortcut) =>
      getShortcutVisibility(shortcut, workspace, project) === 'available',
  )
}
