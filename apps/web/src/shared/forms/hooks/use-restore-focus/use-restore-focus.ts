import { useEffect, useRef } from 'react'

export function useRestoreFocus(isSubmitting: boolean) {
  const rememberedRef = useRef<Element | null>(null)

  useEffect(() => {
    const remembered = rememberedRef.current

    if (isSubmitting || !remembered) return

    rememberedRef.current = null

    const hasLostFocus =
      document.activeElement === null || document.activeElement === document.body

    if (
      hasLostFocus &&
      remembered instanceof HTMLElement &&
      remembered.isConnected
    ) {
      remembered.focus()
    }
  }, [isSubmitting])

  return () => {
    rememberedRef.current = document.activeElement
  }
}
