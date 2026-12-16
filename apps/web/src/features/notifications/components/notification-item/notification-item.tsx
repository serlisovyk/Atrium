import { useTranslation } from 'react-i18next'
import { VisuallyHidden } from '@atrium/ui'
import { formatDateTime } from '@shared/utils/format-date-time'
import { useNotificationText } from '../../hooks'
import type { NotificationItemProps } from '../../types'
import { NotificationIcon } from '../notification-icon'
import { NotificationLink } from '../notification-link'
import styles from './notification-item.module.css'

export function NotificationItem({ notification, onOpen }: NotificationItemProps) {
  const { type, actor, project, workspace, readAt, createdAt } = notification

  const { t, i18n } = useTranslation()

  const { getNotificationText } = useNotificationText()

  const isUnread = readAt === null

  const context = project?.name ?? workspace?.name

  return (
    <li className={styles.item}>
      <NotificationLink
        notification={notification}
        className={styles.link}
        onClick={() => onOpen(notification)}
      >
        <NotificationIcon type={type} />
        <span className={styles.details}>
          {actor && <span className={styles.actor}>{actor.name}</span>}
          <span className={styles.text} data-unread={isUnread || undefined}>
            {isUnread && (
              <VisuallyHidden>{t('notifications.unread')}: </VisuallyHidden>
            )}
            {getNotificationText(notification)}
          </span>
          <span className={styles.meta}>
            {context && <span>{context}</span>}
            <time dateTime={createdAt}>
              {formatDateTime(createdAt, i18n.language)}
            </time>
          </span>
        </span>
        {isUnread && <span className={styles.dot} aria-hidden="true" />}
      </NotificationLink>
    </li>
  )
}
