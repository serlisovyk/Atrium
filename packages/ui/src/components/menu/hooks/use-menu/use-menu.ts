import { useId, useRef, useState, type MouseEvent, type ToggleEvent } from 'react'
import { MENU_ITEM_SELECTOR, OPEN_STATE } from '../../constants'
import { useMenuKeyboard } from '../use-menu-keyboard'
import { usePopoverPlacement } from '@ui/hooks'

export function useMenu() {
  const menuId = useId()

  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const [isOpen, setIsOpen] = useState(false)

  const { start, stop } = usePopoverPlacement()

  const { handleKeyDown } = useMenuKeyboard(panelRef)

  const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()

    const trigger = triggerRef.current
    const panel = panelRef.current

    if (!trigger || !panel) return

    stop()

    if (!panel.togglePopover()) return

    start(trigger, panel)

    panel
      .querySelector<HTMLElement>(MENU_ITEM_SELECTOR)
      ?.focus({ preventScroll: true })
  }

  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const isNowOpen = event.newState === OPEN_STATE

    if (!isNowOpen) stop()

    setIsOpen(isNowOpen)
  }

  const handlePanelClick = (event: MouseEvent<HTMLDivElement>) => {
    const isItem =
      event.target instanceof Element &&
      event.target.closest(MENU_ITEM_SELECTOR) !== null

    if (!isItem) return

    const panel = panelRef.current

    if (panel?.contains(document.activeElement)) {
      triggerRef.current?.focus({ preventScroll: true })
    }

    panel?.hidePopover()
  }

  return {
    menuId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handleKeyDown,
    handlePanelClick,
  }
}
