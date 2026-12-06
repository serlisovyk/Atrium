import { useSidebarStore } from '../../sidebar-store'
import { useIsDesktop } from '../use-is-desktop'

export function useIsSidebarCollapsed() {
  const isCollapsed = useSidebarStore((state) => state.isCollapsed)

  const isDesktop = useIsDesktop()

  return isCollapsed && isDesktop
}
