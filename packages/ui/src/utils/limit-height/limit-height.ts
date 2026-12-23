import { size, type Middleware } from '@floating-ui/dom'
import { AVAILABLE_HEIGHT_PROPERTY, NO_EDGE_PADDING } from './constants'

function restoreScroll(panel: HTMLElement, held: unknown) {
  if (typeof held !== 'object' || !held || !('scrollTop' in held)) return

  if (typeof held.scrollTop === 'number') {
    panel.scrollTop = held.scrollTop
  }
}

export function limitHeight(padding = NO_EDGE_PADDING): Middleware {
  return size({
    padding,
    apply({ availableHeight, elements, middlewareData }) {
      elements.floating.style.setProperty(
        AVAILABLE_HEIGHT_PROPERTY,
        `${availableHeight}px`,
      )
      restoreScroll(elements.floating, middlewareData.holdSide)
    },
  })
}
