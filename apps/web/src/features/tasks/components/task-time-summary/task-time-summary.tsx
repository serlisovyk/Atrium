import { useTranslation } from 'react-i18next'
import { useEstimateUnits } from '../../hooks'
import type { TaskTimeSummaryProps } from '../../types'
import { formatEstimate, getTimeSummary } from '../../utils'
import styles from './task-time-summary.module.css'

export function TaskTimeSummary({ task }: TaskTimeSummaryProps) {
  const { t } = useTranslation()

  const units = useEstimateUnits()

  const { spentMinutes, estimateMinutes, percent, overrunMinutes } =
    getTimeSummary(task)

  const spent = formatEstimate(spentMinutes, units)

  const hasSubtasks = task.parentId === null && task.subtaskProgress.total > 0

  const isOverrun = overrunMinutes > 0

  return (
    <div className={styles.summary}>
      <dl className={styles.figures}>
        <div className={styles.figure}>
          <dt>{t('tasks.time.spent')}</dt>
          <dd>{spent}</dd>
        </div>
        <div className={styles.figure}>
          <dt>{t('tasks.fields.estimate')}</dt>
          <dd>
            {estimateMinutes === null
              ? t('tasks.time.noEstimate')
              : formatEstimate(estimateMinutes, units)}
          </dd>
        </div>
        {hasSubtasks && (
          <div className={styles.figure}>
            <dt>{t('tasks.time.withSubtasks')}</dt>
            <dd>{formatEstimate(task.spentWithSubtasksMinutes, units)}</dd>
          </div>
        )}
      </dl>
      {estimateMinutes !== null && percent !== null && (
        <div
          role="progressbar"
          aria-label={t('tasks.time.bar')}
          aria-valuemin={0}
          aria-valuemax={estimateMinutes}
          aria-valuenow={Math.min(spentMinutes, estimateMinutes)}
          aria-valuetext={t('tasks.time.barValue', {
            spent,
            estimate: formatEstimate(estimateMinutes, units),
          })}
          data-overrun={isOverrun}
          className={styles.bar}
        >
          <div className={styles.fill} style={{ inlineSize: `${percent}%` }} />
        </div>
      )}
      {isOverrun && (
        <p className={styles.overrun}>
          {t('tasks.time.overrun', {
            time: formatEstimate(overrunMinutes, units),
          })}
        </p>
      )}
    </div>
  )
}
