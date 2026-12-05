import { useEffect, useId, useRef, useState, type ToggleEvent } from 'react'
import { LINK_SELECTOR } from '@app/layout/constants'
import { DESKTOP_QUERY, OPEN_STATE } from '../../constants'

export function useShell() {
  const sidebarId = useId()

  const sidebarRef = useRef<HTMLElement>(null)

  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY)

    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) sidebarRef.current?.hidePopover()
    }

    query.addEventListener('change', handleChange)

    return () => query.removeEventListener('change', handleChange)
  }, [])

  const handleMenuClick = () => sidebarRef.current?.togglePopover()

  const handleSidebarToggle = (event: ToggleEvent<HTMLElement>) => {
    const isOpen = event.newState === OPEN_STATE

    setIsSidebarOpen(isOpen)

    if (isOpen) sidebarRef.current?.querySelector(LINK_SELECTOR)?.focus()
  }

  return {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  }
}
