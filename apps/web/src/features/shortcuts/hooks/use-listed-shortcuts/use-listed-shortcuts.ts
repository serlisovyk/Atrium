import { useOpenWorkspace } from '@features/workspaces'
import { SHORTCUTS } from '../../constants'
import type { ListedShortcut } from '../../types'
import { getShortcutVisibility } from '../../utils'

export function useListedShortcuts() {
  const workspace = useOpenWorkspace()

  return SHORTCUTS.flatMap((shortcut): ListedShortcut[] => {
    const visibility = getShortcutVisibility(shortcut, workspace)

    if (visibility === 'hidden') return []

    return [{ shortcut, isMuted: visibility === 'muted' }]
  })
}
