import { Fragment } from 'react'
import type { SkeletonListProps } from '../../types'
import styles from './skeleton-list.module.css'

export function SkeletonList({ label, count, children }: SkeletonListProps) {
  const rows = Array.from({ length: count }, (_value, index) => index)

  return (
    <div role="status" aria-busy="true" aria-label={label} className={styles.list}>
      {rows.map((row) => (
        <Fragment key={row}>{children}</Fragment>
      ))}
    </div>
  )
}
