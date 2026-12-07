import type { ListedShortcut, ShortcutGroup } from './shortcut.types'

export interface ShortcutsGroupProps {
  group: ShortcutGroup
  items: readonly ListedShortcut[]
}
