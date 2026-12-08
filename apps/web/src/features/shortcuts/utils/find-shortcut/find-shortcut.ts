import { SHORTCUTS } from '../../constants'
import type { ShortcutId } from '../../types'

export function findShortcut(id: ShortcutId) {
  return SHORTCUTS.find((shortcut) => shortcut.id === id)
}
