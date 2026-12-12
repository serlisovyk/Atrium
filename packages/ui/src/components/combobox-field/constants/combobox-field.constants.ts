import {
  flip,
  offset,
  shift,
  size,
  type ComputePositionConfig,
} from '@floating-ui/dom'
import { POPOVER_OFFSET } from '@ui/utils/place-popover/constants'

export const NO_ACTIVE_INDEX = -1

export const ACTIVE_OPTION_SELECTOR = '[data-active="true"]'

export const LIST_OPTIONS: Partial<ComputePositionConfig> = {
  placement: 'bottom-start',
  strategy: 'fixed',
  middleware: [
    offset(POPOVER_OFFSET),
    flip(),
    shift(),
    size({
      apply({ rects, elements }) {
        elements.floating.style.width = `${rects.reference.width}px`
      },
    }),
  ],
}
