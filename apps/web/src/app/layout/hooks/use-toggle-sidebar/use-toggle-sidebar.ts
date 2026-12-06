import { useSidebarStore } from '../../sidebar-store'

export function useToggleSidebar() {
  return useSidebarStore((state) => state.toggle)
}
