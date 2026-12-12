import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ToggleEvent,
} from 'react'
import { usePopoverPlacement } from '@ui/hooks'
import {
  FIRST_CONTROL_SELECTOR,
  OPEN_STATE,
  POPOVER_SELECTOR,
} from '../../constants'

export function usePopoverChip() {
  const panelId = useId()

  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const [isOpen, setIsOpen] = useState(false)

  const { start, stop } = usePopoverPlacement()

  const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()

    const trigger = triggerRef.current
    const panel = panelRef.current

    if (!trigger || !panel) return

    stop()

    if (!panel.togglePopover()) return

    start(trigger, panel)

    panel
      .querySelector<HTMLElement>(FIRST_CONTROL_SELECTOR)
      ?.focus({ preventScroll: true })
  }

  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const isNowOpen = event.newState === OPEN_STATE

    if (!isNowOpen) stop()

    setIsOpen(isNowOpen)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isOwnEvent =
      event.target instanceof Element &&
      event.target.closest(POPOVER_SELECTOR) === panelRef.current

    if (event.key !== 'Escape' || !isOwnEvent) return

    event.preventDefault()
    panelRef.current?.hidePopover()
    triggerRef.current?.focus()
  }

  const handleChange = (event: ChangeEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLSelectElement) panelRef.current?.hidePopover()
  }

  return {
    panelId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handleKeyDown,
    handleChange,
  }
}
