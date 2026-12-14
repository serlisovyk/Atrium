import type { ScrollTableProps } from '../../types'
import styles from './scroll-table.module.css'

export function ScrollTable({ label, children }: ScrollTableProps) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={styles.region}>
      <table aria-label={label} className={styles.table}>
        {children}
      </table>
    </div>
  )
}
