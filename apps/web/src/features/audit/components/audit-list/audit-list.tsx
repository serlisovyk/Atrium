import { AuditItem } from '../audit-item'
import type { AuditListProps } from '../../types'
import styles from './audit-list.module.css'

export function AuditList({ events }: AuditListProps) {
  return (
    <ul className={styles.list}>
      {events.map((event) => (
        <AuditItem key={event.id} event={event} />
      ))}
    </ul>
  )
}
