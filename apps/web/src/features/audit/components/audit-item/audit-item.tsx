import { useTranslation } from 'react-i18next'
import { Avatar } from '@atrium/ui'
import { formatDateTime } from '@shared/utils/format-date-time'
import { useAuditEventText } from '../../hooks'
import { AuditEventIcon } from '../audit-event-icon'
import type { AuditItemProps } from '../../types'
import styles from './audit-item.module.css'

export function AuditItem({ event, motion }: AuditItemProps) {
  const { i18n } = useTranslation()

  const { getAccountName, getEventText } = useAuditEventText()

  const { id, type, actor, createdAt } = event

  const actorName = getAccountName(actor)

  return (
    <li className={styles.item} data-row-motion={motion}>
      <AuditEventIcon type={type} />
      <Avatar id={actor?.id ?? id} name={actorName} src={actor?.avatarUrl} />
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
