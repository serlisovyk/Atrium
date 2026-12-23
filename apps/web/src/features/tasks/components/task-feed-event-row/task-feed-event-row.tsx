import { useTranslation } from 'react-i18next'
import { getPersonName } from '@shared/utils/get-person-name'
import type { TaskFeedEventRowProps } from '../../types'
import { getFeedEventText, getFeedLinkedTask } from '../../utils'
import { TaskFeedLinkedTask } from '../task-feed-linked-task'
import { TaskFeedTime } from '../task-feed-time'
import styles from './task-feed-event-row.module.css'

export function TaskFeedEventRow({ event }: TaskFeedEventRowProps) {
  const { t, i18n } = useTranslation()

  const actorName = getPersonName(event.actor?.name, t)

  const linkedTask = getFeedLinkedTask(event)

  return (
    <li className={styles.event}>
      <span className={styles.actor}>{actorName}</span>
      <span>{getFeedEventText(event, t, i18n.language)}</span>
      {linkedTask !== undefined && <TaskFeedLinkedTask task={linkedTask} />}
      <span className={styles.time}>
        <TaskFeedTime isoDate={event.createdAt} />
      </span>
    </li>
  )
}
