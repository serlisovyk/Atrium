import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'

const POPOVER_OFFSET = 4

export function placePopover(anchor: HTMLElement, popover: HTMLElement) {
  const updatePosition = () => {
    void computePosition(anchor, popover, {
      placement: 'bottom-start',
      strategy: 'fixed',
      middleware: [offset(POPOVER_OFFSET), flip(), shift()],
    }).then(({ x, y }) => {
      popover.style.left = `${String(x)}px`
      popover.style.top = `${String(y)}px`
    })
  }

  return autoUpdate(anchor, popover, updatePosition)
}
