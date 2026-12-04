import type { ReactNode } from 'react'
import styles from './menu.module.css'

interface MenuItemRadioProps {
  isChecked: boolean
  onSelect: () => void
  children: ReactNode
}

export function MenuItemRadio({
  isChecked,
  onSelect,
  children,
}: MenuItemRadioProps) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={isChecked}
      className={styles.item}
      onClick={onSelect}
    >
      {children}
    </button>
  )
}
