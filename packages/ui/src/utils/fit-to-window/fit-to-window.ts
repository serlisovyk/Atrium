import { limitShift, shift, type Middleware } from '@floating-ui/dom'
import { limitHeight, NO_EDGE_PADDING } from '@ui/utils/limit-height'

export function fitToWindow(padding = NO_EDGE_PADDING): Middleware[] {
  return [
    shift({
      crossAxis: true,
      padding,
      limiter: limitShift({ mainAxis: false }),
    }),
    limitHeight(padding),
  ]
}
