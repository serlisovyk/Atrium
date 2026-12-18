import type { RememberedFocus } from '../../types'

export function findFocusTarget({ element, form, name }: RememberedFocus) {
  if (element.isConnected) return element

  const sameName = form?.elements.namedItem(name)

  return sameName instanceof HTMLElement ? sameName : null
}
