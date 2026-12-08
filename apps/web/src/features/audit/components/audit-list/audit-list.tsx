import { useRowMotion } from '@shared/hooks'
import { AuditItem } from '../audit-item'
import type { AuditListProps } from '../../types'
import styles from './audit-list.module.css'

export function AuditList({ events, hasMotion = false, scope }: AuditListProps) {
  const eventIds = events.map(({ id }) => id)

  const { getRowMotion } = useRowMotion({
    ids: hasMotion ? eventIds : undefined,
    scope,
  })

  return (
    <ul className={styles.list}>
      {events.map((event) => (
        <AuditItem key={event.id} event={event} motion={getRowMotion(event.id)} />
      ))}
    </ul>
  )
}
