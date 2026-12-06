import { useShortcutsStore } from '../../shortcuts-store'

export function useOpenShortcuts() {
  return useShortcutsStore((state) => state.open)
}
