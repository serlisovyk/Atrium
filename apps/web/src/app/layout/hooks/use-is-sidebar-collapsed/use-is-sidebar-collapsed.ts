import { useSidebarStore } from '../../sidebar-store'

export function useIsSidebarCollapsed() {
  return useSidebarStore((state) => state.isCollapsed)
}
