import { useOpenWorkspace } from '@app/layout/hooks'
import { SHORTCUTS } from '../../constants'
import { getShortcutVisibility } from '../../utils'

export function useAvailableShortcuts() {
  const workspace = useOpenWorkspace()

  return SHORTCUTS.filter(
    (shortcut) => getShortcutVisibility(shortcut, workspace) === 'available',
  )
}
