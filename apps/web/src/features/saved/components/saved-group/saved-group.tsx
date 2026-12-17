import { useId } from 'react'
import type { SavedGroupProps } from '../../types'
import styles from './saved-group.module.css'

export function SavedGroup({ title, children }: SavedGroupProps) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className={styles.group}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <ul className={styles.list}>{children}</ul>
    </section>
  )
}
