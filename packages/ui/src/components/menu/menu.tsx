import type { MenuProps } from '../../types'
import { Button } from '../button'
import { Tooltip } from '../tooltip'
import { useMenu } from './hooks'
import styles from './menu.module.css'

export function Menu(props: MenuProps) {
  const { label, trigger, tooltip, children } = props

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

  const button = (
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
  )

  return (
    <>
      {tooltip ? (
        <Tooltip label={tooltip} placement="bottom">
          {button}
        </Tooltip>
      ) : (
        button
      )}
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
