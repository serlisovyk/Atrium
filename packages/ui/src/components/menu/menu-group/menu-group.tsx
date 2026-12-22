import { useId } from 'react'
import type { MenuGroupProps } from '@ui/types'
import styles from '../menu.module.css'

export function MenuGroup({ label, children }: MenuGroupProps) {
  const labelId = useId()

  return (
    <div role="group" aria-labelledby={labelId} className={styles.group}>
      <span id={labelId} className={styles.groupLabel}>
        {label}
      </span>
      {children}
    </div>
  )
}
