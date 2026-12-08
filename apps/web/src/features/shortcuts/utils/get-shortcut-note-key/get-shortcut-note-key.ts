import type { Shortcut } from '../../types'

export function getShortcutNoteKey({ action }: Shortcut) {
  if (action.kind === 'newTask') return 'shortcuts.projectOnly'

  return 'shortcuts.workspaceOnly'
}
