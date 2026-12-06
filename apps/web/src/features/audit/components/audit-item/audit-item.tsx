import { useTranslation } from 'react-i18next'
import { Avatar } from '@atrium/ui'
import { formatDateTime } from '@shared/utils/format-date-time'
import { useAuditEventText } from '../../hooks'
import type { AuditItemProps } from '../../types'
import styles from './audit-item.module.css'

export function AuditItem({ event }: AuditItemProps) {
  const { i18n } = useTranslation()

  const { getAccountName, getEventText } = useAuditEventText()

  const { id, actor, createdAt } = event

  const actorName = getAccountName(actor)

  return (
    <li className={styles.item}>
      <Avatar id={actor?.id ?? id} name={actorName} />
      <div className={styles.details}>
        <p className={styles.actor}>{actorName}</p>
        <p>{getEventText(event)}</p>
        <p className={styles.meta}>
          {actor && <span>{actor.email}</span>}
          <time dateTime={createdAt}>
            {formatDateTime(createdAt, i18n.language)}
          </time>
        </p>
      </div>
    </li>
  )
}
