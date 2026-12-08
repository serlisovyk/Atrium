import { VIEW_TRANSITION_TYPES_SELECTOR } from '../../constants'
import { getPageTransitionTypes } from '../get-page-transition-types'

export function getPageViewTransition() {
  const canTellTypes =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports(VIEW_TRANSITION_TYPES_SELECTOR)

  return canTellTypes && { types: getPageTransitionTypes }
}
