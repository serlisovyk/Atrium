export function hasTransition(element: Element) {
  return parseFloat(getComputedStyle(element).transitionDuration) > 0
}
