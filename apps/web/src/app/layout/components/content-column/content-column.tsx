import type { PropsWithChildren } from 'react'
import styles from './content-column.module.css'

export function ContentColumn({ children }: PropsWithChildren) {
  return <div className={styles.column}>{children}</div>
}
