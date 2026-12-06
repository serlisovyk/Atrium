import { useEffect } from 'react'
import { SIDEBAR_SHORTCUT_CODE } from '../../constants'
import { isEditableTarget } from '../../utils'
import { useIsDesktop } from '../use-is-desktop'
import { useToggleSidebar } from '../use-toggle-sidebar'

export function useSidebarShortcut() {
  const toggleSidebar = useToggleSidebar()

  const isDesktop = useIsDesktop()

  useEffect(() => {
    if (!isDesktop) return

    const handleKeyDown = (event: KeyboardEvent) => {
      const isShortcut =
        event.code === SIDEBAR_SHORTCUT_CODE && (event.ctrlKey || event.metaKey)

      if (!isShortcut || isEditableTarget(event.target)) return

      event.preventDefault()
      toggleSidebar()
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDesktop, toggleSidebar])
}
