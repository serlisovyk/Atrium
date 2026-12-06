import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { getAuditEventIcon } from '../../utils'
import type { AuditEventIconProps } from '../../types'
import styles from './audit-event-icon.module.css'

export function AuditEventIcon({ type }: AuditEventIconProps) {
  const { icon: Icon, category } = getAuditEventIcon(type)

  return (
    <span className={styles.circle} data-category={category}>
      <Icon aria-hidden="true" strokeWidth={ICON_STROKE_WIDTH} />
    </span>
  )
}
