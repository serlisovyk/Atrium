import type { PropsWithChildren } from 'react'
import styles from './picture-placeholder.module.css'

export function PicturePlaceholder({ children }: PropsWithChildren) {
  return <span className={styles.placeholder}>{children}</span>
}
