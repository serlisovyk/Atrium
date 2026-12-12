import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { MIN_PROGRESS_MAX } from '../../constants'
import type { BoardSprintProgressProps } from '../../types'
import { getDaysLeft } from '../../utils'
import styles from './board-sprint-progress.module.css'

export function BoardSprintProgress(props: BoardSprintProgressProps) {
  const { donePoints, totalPoints, endDate, today } = props

  const { t } = useTranslation()

  const captionId = useId()

  const daysLeft = endDate === null ? null : getDaysLeft(endDate, today)

  const getDaysText = (days: number) => {
    if (days === 0) return t('board.sprint.lastDay')
    if (days < 0) return t('board.sprint.overdue', { count: -days })

    return t('board.sprint.daysLeft', { count: days })
  }

  return (
    <div className={styles.progress}>
      <progress
        className={styles.bar}
        value={donePoints}
        max={Math.max(totalPoints, MIN_PROGRESS_MAX)}
        aria-labelledby={captionId}
      />
      <span id={captionId} className={styles.caption}>
        {t('board.sprint.points', { done: donePoints, total: totalPoints })}
      </span>
      {daysLeft !== null && (
        <span className={styles.days} data-overdue={daysLeft < 0 || undefined}>
          {getDaysText(daysLeft)}
        </span>
      )}
    </div>
  )
}
