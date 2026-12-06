import { useShortcutsStore } from '../../shortcuts-store'

export function useIsShortcutsDialogOpen() {
  return useShortcutsStore((state) => state.isDialogOpen)
}
