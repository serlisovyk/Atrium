import type { ReactNode } from 'react'
import styles from '../menu.module.css'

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
      {isChecked ? (
        <svg
          className={styles.check}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m5 12 5 5 9-10" />
        </svg>
      ) : null}
    </button>
  )
}
