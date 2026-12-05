import type { KeyboardEvent, RefObject } from 'react'
import { wrapIndex } from '@ui/utils/wrap-index'
import { MENU_ITEM_SELECTOR } from '../../constants'

export function useMenuKeyboard(panelRef: RefObject<HTMLDivElement | null>) {
  const getItems = () => {
    return Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR) ?? [],
    )
  }

  const focusItem = (index: number) => {
    const items = getItems()

    items[wrapIndex(index, items.length)]?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = getItems().findIndex(
      (item) => item === document.activeElement,
    )

    switch (event.key) {
      case 'Enter':
        getItems()[currentIndex]?.click()
        break
      case 'ArrowDown':
        focusItem(currentIndex + 1)
        break
      case 'ArrowUp':
        focusItem(currentIndex - 1)
        break
      case 'Home':
        focusItem(0)
        break
      case 'End':
        focusItem(-1)
        break
      default:
        return
    }

    event.preventDefault()
  }

  return { handleKeyDown }
}
