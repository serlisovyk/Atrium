import type { BoardStripProps } from '../../types'
import styles from './board-strip.module.css'

export function BoardStrip({ label, children }: BoardStripProps) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={styles.board}>
      {children}
    </div>
  )
}
