import { useId } from 'react'
import type { CardProps } from '../../types'
import styles from './card.module.css'

export function Card({ title, footer, children }: CardProps) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.card}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
      {children}
      {footer && <div className={styles.footer}>{footer}</div>}
    </section>
  )
}
