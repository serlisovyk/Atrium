import type { PropsWithChildren } from 'react'
import styles from './header-actions.module.css'

export function HeaderActions({ children }: PropsWithChildren) {
  return <div className={styles.actions}>{children}</div>
}
