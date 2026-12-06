import { useShortcuts } from '../../hooks'
import { ShortcutsDialog } from '../shortcuts-dialog'

export function ShortcutsHost() {
  useShortcuts()

  return <ShortcutsDialog />
}
