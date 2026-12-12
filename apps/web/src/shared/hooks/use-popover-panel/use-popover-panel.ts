import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ToggleEvent,
} from 'react'
import { usePopoverPlacement } from '@atrium/ui'
import { POPOVER_OPEN_STATE } from '../../constants'

export function usePopoverPanel() {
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
    panel.focus({ preventScroll: true })
  }

  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return

    const isNowOpen = event.newState === POPOVER_OPEN_STATE

    if (!isNowOpen) stop()

    setIsOpen(isNowOpen)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return

    event.preventDefault()
    panelRef.current?.hidePopover()
    triggerRef.current?.focus()
  }

  return {
    panelId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handleKeyDown,
  }
}
