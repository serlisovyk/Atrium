import { flip, shift, type Middleware } from '@floating-ui/dom'
import { holdSide } from '@ui/utils/hold-side'
import { limitHeight } from '@ui/utils/limit-height'
import { LIST_SIDES } from './constants'

export function fitBesideAnchor(): Middleware[] {
  return [
    holdSide(),
    flip({ fallbackPlacements: LIST_SIDES }),
    shift(),
    limitHeight(),
  ]
}
