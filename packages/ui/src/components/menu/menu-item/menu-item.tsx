import type { ReactNode } from 'react'
import styles from '../menu.module.css'

interface MenuItemProps {
  onSelect: () => void
  children: ReactNode
}

export function MenuItem({ onSelect, children }: MenuItemProps) {
  return (
    <button type="button" role="menuitem" className={styles.item} onClick={onSelect}>
      {children}
    </button>
  )
}
