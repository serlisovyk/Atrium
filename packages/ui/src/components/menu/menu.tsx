import type { ReactNode } from 'react'
import { Button } from '@ui/components/button'
import { useMenu } from './use-menu'
import styles from './menu.module.css'

interface MenuProps {
  label: string
  trigger: ReactNode
  children: ReactNode
}

export function Menu({ label, trigger, children }: MenuProps) {
  const {
    menuId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handleKeyDown,
    handlePanelClick,
  } = useMenu()

  return (
    <>
      <Button
        ref={triggerRef}
        variant="ghost"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        popoverTarget={menuId}
        onClick={handleTriggerClick}
      >
        {trigger}
      </Button>
      <div
        ref={panelRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-label={label}
        className={styles.menu}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
        onClick={handlePanelClick}
      >
        {children}
      </div>
    </>
  )
}
