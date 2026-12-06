import type { ComputePositionConfig } from '@floating-ui/dom'
import { useEffect, useRef } from 'react'
import { placePopover } from '@ui/utils/place-popover'

export function usePopoverPlacement(options?: Partial<ComputePositionConfig>) {
  const stopRef = useRef<() => void>(undefined)

  const stop = () => {
    stopRef.current?.()
    stopRef.current = undefined
  }

  const start = (anchor: HTMLElement, popover: HTMLElement) => {
    stop()
    stopRef.current = placePopover(anchor, popover, options)
  }

  useEffect(() => stop, [])

  return { start, stop }
}
