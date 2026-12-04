import { useHealthQuery } from '@features/health/health.query'
import { HEALTH_STATUS_LABEL } from '@features/health/constants'
import styles from './health-status.module.css'

export function HealthStatus() {
  const { status } = useHealthQuery()

  const label = HEALTH_STATUS_LABEL[status]

  return (
    <p className={styles.status} role="status" data-state={status}>
      {label}
    </p>
  )
}
