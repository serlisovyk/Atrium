import {
  autoUpdate,
  computePosition,
  type ComputePositionConfig,
} from '@floating-ui/dom'
import { POPOVER_OPTIONS } from './constants'

export function placePopover(
  anchor: HTMLElement,
  popover: HTMLElement,
  options: Partial<ComputePositionConfig> = POPOVER_OPTIONS,
) {
  const update = async () => {
    const { x, y } = await computePosition(anchor, popover, options)

    popover.style.left = `${x}px`
    popover.style.top = `${y}px`
  }

  return autoUpdate(anchor, popover, () => void update())
}
