import { Skeleton } from '@atrium/ui'
import { BOARD_SKELETON_CARDS } from '../../constants'
import styles from './board-column-skeleton.module.css'

const CARDS = Array.from({ length: BOARD_SKELETON_CARDS }, (_value, index) => index)

export function BoardColumnSkeleton() {
  return (
    <div className={styles.column}>
      <div className={styles.header}>
        <Skeleton />
      </div>
      {CARDS.map((card) => (
        <div key={card} className={styles.card}>
          <Skeleton />
          <Skeleton />
        </div>
      ))}
    </div>
  )
}
