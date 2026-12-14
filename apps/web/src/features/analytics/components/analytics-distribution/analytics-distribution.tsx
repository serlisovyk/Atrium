import { Card } from '@atrium/ui'
import type { AnalyticsDistributionProps } from '../../types'
import styles from './analytics-distribution.module.css'

export function AnalyticsDistribution({
  title,
  items,
  total,
}: AnalyticsDistributionProps) {
  return (
    <Card title={title}>
      <ul aria-label={title} className={styles.list}>
        {items.map(({ id, label, count }) => (
          <li key={id} className={styles.row}>
            <span className={styles.label}>{label}</span>
            <span className={styles.count}>{count}</span>
            <progress
              value={count}
              max={total}
              aria-hidden="true"
              className={styles.bar}
            />
          </li>
        ))}
      </ul>
    </Card>
  )
}
