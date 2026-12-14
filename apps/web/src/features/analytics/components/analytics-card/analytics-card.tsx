import type { AnalyticsCardProps } from '../../types'
import styles from './analytics-card.module.css'

export function AnalyticsCard({ card }: AnalyticsCardProps) {
  const { label, value, hint } = card

  return (
    <div className={styles.card}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
      {hint && <dd className={styles.hint}>{hint}</dd>}
    </div>
  )
}
