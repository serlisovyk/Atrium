import { useTranslation } from 'react-i18next'
import type { TaskFeedEventRowProps } from '../../types'
import { getFeedEventText } from '../../utils'
import { TaskFeedTime } from '../task-feed-time'
import styles from './task-feed-event-row.module.css'

export function TaskFeedEventRow({ event }: TaskFeedEventRowProps) {
  const { t, i18n } = useTranslation()

  const actorName = event.actor?.name ?? t('tasks.feed.deletedUser')

  return (
    <li className={styles.event}>
      <span className={styles.actor}>{actorName}</span>
      <span>{getFeedEventText(event, t, i18n.language)}</span>
      <span className={styles.time}>
        <TaskFeedTime isoDate={event.createdAt} />
      </span>
    </li>
  )
}
