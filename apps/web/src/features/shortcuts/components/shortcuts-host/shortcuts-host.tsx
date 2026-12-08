import { useShortcuts } from '../../hooks'
import type { ShortcutsHostProps } from '../../types'
import { ShortcutsDialog } from '../shortcuts-dialog'

export function ShortcutsHost(props: ShortcutsHostProps) {
  useShortcuts(props)

  return <ShortcutsDialog />
}
