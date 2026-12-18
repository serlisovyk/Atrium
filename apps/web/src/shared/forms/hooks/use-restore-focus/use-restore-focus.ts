import { useEffect, useRef } from 'react'
import type { RememberedFocus } from '../../types'
import { findFocusTarget } from '../../utils'

export function useRestoreFocus(isSubmitting: boolean) {
  const rememberedRef = useRef<RememberedFocus | null>(null)

  useEffect(() => {
    const remembered = rememberedRef.current

    if (isSubmitting || !remembered) return

    rememberedRef.current = null

    const hasLostFocus =
      document.activeElement === null || document.activeElement === document.body

    if (!hasLostFocus) return

    const target = findFocusTarget(remembered)

    if (target instanceof HTMLElement) target.focus()
  }, [isSubmitting])

  return () => {
    const { activeElement } = document

    rememberedRef.current = activeElement && {
      element: activeElement,
      form: activeElement.closest('form'),
      name: activeElement.getAttribute('name') ?? '',
    }
  }
}
