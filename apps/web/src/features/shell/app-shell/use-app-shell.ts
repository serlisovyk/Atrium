import { useEffect, useId, useRef, useState, type ToggleEvent } from 'react'

const OPEN_STATE = 'open'
const DESKTOP_QUERY = '(width >= 48rem)'

export function useAppShell() {
  const sidebarId = useId()

  const sidebarRef = useRef<HTMLElement>(null)

  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY)

    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) sidebarRef.current?.hidePopover()
    }

    query.addEventListener('change', handleChange)

    return () => {
      query.removeEventListener('change', handleChange)
    }
  }, [])

  const handleMenuClick = () => {
    sidebarRef.current?.togglePopover()
  }

  const handleSidebarToggle = (event: ToggleEvent<HTMLElement>) => {
    const isOpen = event.newState === OPEN_STATE

    setIsSidebarOpen(isOpen)

    if (isOpen) sidebarRef.current?.querySelector('a')?.focus()
  }

  return {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  }
}
