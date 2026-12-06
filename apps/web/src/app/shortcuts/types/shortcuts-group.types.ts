import type { Shortcut, ShortcutGroup } from './shortcut.types'

export interface ShortcutsGroupProps {
  group: ShortcutGroup
  shortcuts: readonly Shortcut[]
}
