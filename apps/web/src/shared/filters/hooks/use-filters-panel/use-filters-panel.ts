import type { KeyboardEvent } from 'react'
import { usePopoverPanel } from '@shared/hooks'

export function useFiltersPanel() {
  const { handleKeyDown, ...panel } = usePopoverPanel()

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return

    const isOnOpenList =
      event.target instanceof HTMLElement &&
      event.target.getAttribute('aria-expanded') === 'true'

    if (event.key === 'Escape' && isOnOpenList) {
      event.preventDefault()

      return
    }

    handleKeyDown(event)
  }

  return { ...panel, handlePanelKeyDown }
}
