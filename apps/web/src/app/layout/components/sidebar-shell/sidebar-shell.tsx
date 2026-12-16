import type { MouseEvent } from 'react'
import type { SidebarShellProps } from '@app/types'
import { SIDEBAR_CLOSING_SELECTOR } from '../../constants'
import { useIsSidebarCollapsed, useToggleSidebar } from '../../hooks'
import { SidebarToggle } from '../sidebar-toggle'
import styles from './sidebar-shell.module.css'

export function SidebarShell({ id, ref, children, onToggle }: SidebarShellProps) {
  const isCollapsed = useIsSidebarCollapsed()
  const toggleSidebar = useToggleSidebar()

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const isClosing =
      event.target instanceof Element &&
      event.target.closest(SIDEBAR_CLOSING_SELECTOR) !== null

    if (isClosing) event.currentTarget.hidePopover()
  }

  return (
    <nav
      ref={ref}
      id={id}
      popover="auto"
      className={styles.sidebar}
      data-collapsed={isCollapsed}
      onToggle={onToggle}
      onClick={handleClick}
    >
      <ul className={styles.list}>{children}</ul>
      <SidebarToggle
        sidebarId={id}
        isCollapsed={isCollapsed}
        onToggle={toggleSidebar}
      />
    </nav>
  )
}
