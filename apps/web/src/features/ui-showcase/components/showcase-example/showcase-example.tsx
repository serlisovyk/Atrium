import type { ShowcaseExampleProps } from '../../types'
import styles from './showcase-example.module.css'

export function ShowcaseExample({ title, children }: ShowcaseExampleProps) {
  return (
    <div className={styles.example}>
      <p className={styles.title}>{title}</p>
      <div className={styles.body}>{children}</div>
    </div>
  )
}
