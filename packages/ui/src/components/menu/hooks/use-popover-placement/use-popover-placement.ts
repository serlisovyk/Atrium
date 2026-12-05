import { useEffect, useRef } from 'react'
import { placePopover } from '@ui/utils/place-popover'

export function usePopoverPlacement() {
  const stopRef = useRef<() => void>(undefined)

  const stop = () => {
    stopRef.current?.()
    stopRef.current = undefined
  }

  const start = (anchor: HTMLElement, popover: HTMLElement) => {
    stop()
    stopRef.current = placePopover(anchor, popover)
  }

  useEffect(() => stop, [])

  return { start, stop }
}
