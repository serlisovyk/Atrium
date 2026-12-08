import { useOpenProject } from '@features/projects'
import { useOpenWorkspace } from '@features/workspaces'
import { SHORTCUTS } from '../../constants'
import type { ListedShortcut } from '../../types'
import { getShortcutVisibility } from '../../utils'

export function useListedShortcuts() {
  const workspace = useOpenWorkspace()
  const project = useOpenProject()

  return SHORTCUTS.flatMap((shortcut): ListedShortcut[] => {
    const visibility = getShortcutVisibility(shortcut, workspace, project)

    if (visibility === 'hidden') return []

    return [{ shortcut, isMuted: visibility === 'muted' }]
  })
}
