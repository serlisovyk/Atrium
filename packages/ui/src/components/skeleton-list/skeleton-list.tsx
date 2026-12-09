import { Fragment } from 'react'
import type { SkeletonListProps } from '../../types'
import styles from './skeleton-list.module.css'

export function SkeletonList(props: SkeletonListProps) {
  const { label, count, direction = 'column', children } = props

  const rows = Array.from({ length: count }, (_value, index) => index)

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      data-direction={direction}
      className={styles.list}
    >
      {rows.map((row) => (
        <Fragment key={row}>{children}</Fragment>
      ))}
    </div>
  )
}
