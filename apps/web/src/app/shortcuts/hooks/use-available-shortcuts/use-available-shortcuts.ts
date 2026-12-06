import { useOpenWorkspace } from '@app/layout/hooks'
import { SHORTCUTS } from '../../constants'
import { isShortcutAvailable } from '../../utils'

export function useAvailableShortcuts() {
  const workspace = useOpenWorkspace()

  return SHORTCUTS.filter((shortcut) => isShortcutAvailable(shortcut, workspace))
}
