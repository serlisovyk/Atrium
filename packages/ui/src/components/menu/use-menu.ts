import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ToggleEvent,
} from 'react'
import { placePopover } from './place-popover'

const ITEM_SELECTOR = '[role^="menuitem"]'
const OPEN_STATE = 'open'

function wrapIndex(index: number, length: number) {
  if (index >= length) return 0
  if (index < 0) return length - 1

  return index
}

export function useMenu() {
  const menuId = useId()

  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const [isOpen, setIsOpen] = useState(false)

  const stopPlacementRef = useRef<() => void>(undefined)

  const stopPlacement = () => {
    stopPlacementRef.current?.()
    stopPlacementRef.current = undefined
  }

  useEffect(() => stopPlacement, [])

  const getItems = () =>
    Array.from(panelRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? [])

  const focusItem = (index: number) => {
    const items = getItems()
    items[wrapIndex(index, items.length)]?.focus()
  }

  const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()

    const trigger = triggerRef.current
    const panel = panelRef.current

    if (!trigger || !panel) return

    stopPlacement()

    if (!panel.togglePopover()) return

    stopPlacementRef.current = placePopover(trigger, panel)
    panel.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus({ preventScroll: true })
  }

  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const isNowOpen = event.newState === OPEN_STATE

    if (!isNowOpen) stopPlacement()

    setIsOpen(isNowOpen)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = getItems().findIndex(
      (item) => item === document.activeElement,
    )

    if (event.key === 'Enter') {
      event.preventDefault()
      getItems()[currentIndex]?.click()
      return
    }

    if (event.key === 'ArrowDown') focusItem(currentIndex + 1)
    else if (event.key === 'ArrowUp') focusItem(currentIndex - 1)
    else if (event.key === 'Home') focusItem(0)
    else if (event.key === 'End') focusItem(-1)
    else return

    event.preventDefault()
  }

  const handlePanelClick = (event: MouseEvent<HTMLDivElement>) => {
    const isItem =
      event.target instanceof Element && event.target.closest(ITEM_SELECTOR) !== null

    if (isItem) panelRef.current?.hidePopover()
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
