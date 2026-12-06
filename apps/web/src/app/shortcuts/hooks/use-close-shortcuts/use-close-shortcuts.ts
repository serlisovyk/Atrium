import { useShortcutsStore } from '../../shortcuts-store'

export function useCloseShortcuts() {
  return useShortcutsStore((state) => state.close)
}
