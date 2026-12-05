import { autoUpdate, computePosition } from '@floating-ui/dom'
import { POPOVER_OPTIONS } from './constants'

export function placePopover(anchor: HTMLElement, popover: HTMLElement) {
  const update = async () => {
    const { x, y } = await computePosition(anchor, popover, POPOVER_OPTIONS)

    popover.style.left = `${x}px`
    popover.style.top = `${y}px`
  }

  return autoUpdate(anchor, popover, () => void update())
}
