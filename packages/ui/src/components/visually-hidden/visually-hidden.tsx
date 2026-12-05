import type { PropsWithChildren } from 'react'
import styles from './visually-hidden.module.css'

export function VisuallyHidden({ children }: PropsWithChildren) {
  return <span className={styles.visuallyHidden}>{children}</span>
}
