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
    const { x, y, placement } = await computePosition(anchor, popover, options)

    popover.style.left = `${x}px`
    popover.style.top = `${y}px`
    popover.dataset.placement = placement
  }

  return autoUpdate(anchor, popover, () => void update())
}
