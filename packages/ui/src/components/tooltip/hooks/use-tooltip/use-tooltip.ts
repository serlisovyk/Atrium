import { useEffect, useId, useRef, type KeyboardEvent } from 'react'
import { usePopoverPlacement } from '@ui/hooks'
import type { TooltipPlacement } from '@ui/types'
import { TOOLTIP_OPTIONS } from '../../constants'

export function useTooltip(isDisabled: boolean, placement: TooltipPlacement) {
  const tooltipId = useId()

  const anchorRef = useRef<HTMLSpanElement>(null)
  const tooltipRef = useRef<HTMLSpanElement>(null)

  const { start, stop } = usePopoverPlacement({ ...TOOLTIP_OPTIONS, placement })

  useEffect(() => {
    if (isDisabled) stop()
  }, [isDisabled, stop])

  const handleShow = () => {
    const anchor = anchorRef.current
    const tooltip = tooltipRef.current

    if (isDisabled || !anchor || !tooltip) return

    tooltip.togglePopover(true)
    start(anchor, tooltip)
  }

  const handleHide = () => {
    stop()
    tooltipRef.current?.togglePopover(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === 'Escape') handleHide()
  }

  return {
    tooltipId,
    anchorRef,
    tooltipRef,
    handleShow,
    handleHide,
    handleKeyDown,
  }
}
