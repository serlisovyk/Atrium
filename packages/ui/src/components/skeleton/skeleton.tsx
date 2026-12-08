import type { SkeletonProps } from '../../types'
import styles from './skeleton.module.css'

export function Skeleton({ shape = 'line' }: SkeletonProps) {
  return <span aria-hidden="true" data-shape={shape} className={styles.skeleton} />
}
