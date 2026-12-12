import { useTranslation } from 'react-i18next'
import { useEstimateUnits } from '../../hooks'
import type { TimeEntryRowProps } from '../../types'
import { formatDueDate, formatEstimate } from '../../utils'
import styles from './time-entry-row.module.css'

export function TimeEntryRow({ entry }: TimeEntryRowProps) {
  const { t, i18n } = useTranslation()

  const units = useEstimateUnits()

  const { author, date, minutes, note } = entry

  return (
    <li className={styles.row}>
      <span className={styles.author}>
        {author?.name ?? t('tasks.feed.deletedUser')}
      </span>
      <time dateTime={date} className={styles.date}>
        {formatDueDate(date, i18n.language)}
      </time>
      <span className={styles.minutes}>{formatEstimate(minutes, units)}</span>
      {note !== '' && <p className={styles.note}>{note}</p>}
    </li>
  )
}
