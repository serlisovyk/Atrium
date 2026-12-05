import type { MenuItemProps } from '@ui/types'
import styles from '../menu.module.css'

export function MenuItem({ onSelect, children }: MenuItemProps) {
  return (
    <button type="button" role="menuitem" className={styles.item} onClick={onSelect}>
      {children}
    </button>
  )
}
