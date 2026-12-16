import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { formatDateTime } from '@shared/utils/format-date-time'
import {
  formatDuration,
  getJobStatus,
  getJobTitleKey,
  parseDailyPattern,
} from '../../utils'
import type { AdminJobItemProps } from '../../types'
import styles from './admin-job-item.module.css'

export function AdminJobItem({ job }: AdminJobItemProps) {
  const { t, i18n } = useTranslation()

  const { name, pattern, nextRunAt, lastRun, lastError } = job

  const status = getJobStatus(job)

  const titleKey = getJobTitleKey(name)

  const dailyTime = pattern === null ? undefined : parseDailyPattern(pattern)

  const schedule =
    dailyTime === undefined
      ? (pattern ?? t('admin.jobs.schedule.none'))
      : t('admin.jobs.schedule.daily', { time: dailyTime })

  return (
    <li className={styles.item}>
      <div className={styles.heading}>
        <div className={styles.names}>
          <p className={styles.title}>{titleKey ? t(titleKey) : name}</p>
          {titleKey && <p className={styles.meta}>{name}</p>}
        </div>
        <Badge>{t(`admin.jobs.item.${status}`)}</Badge>
      </div>
      <dl className={styles.details}>
        <div>
          <dt className={styles.label}>{t('admin.jobs.item.schedule')}</dt>
          <dd>{schedule}</dd>
        </div>
        <div>
          <dt className={styles.label}>{t('admin.jobs.item.nextRun')}</dt>
          <dd>
            {nextRunAt
              ? formatDateTime(nextRunAt, i18n.language)
              : t('admin.jobs.item.none')}
          </dd>
        </div>
        <div>
          <dt className={styles.label}>{t('admin.jobs.item.lastRun')}</dt>
          <dd>
            {lastRun
              ? formatDateTime(lastRun.finishedAt, i18n.language)
              : t('admin.jobs.item.none')}
            {lastRun && (
              <span className={styles.meta}>
                {t('admin.jobs.item.duration', {
                  duration: formatDuration(lastRun.durationMs, i18n.language),
                })}
              </span>
            )}
            {lastRun?.result && (
              <span className={styles.meta}>{lastRun.result.summary}</span>
            )}
          </dd>
        </div>
      </dl>
      {status === 'failed' && lastError && (
        <p className={styles.error}>
          <span className={styles.meta}>
            {t('admin.jobs.item.failedAt', {
              date: formatDateTime(lastError.failedAt, i18n.language),
            })}
          </span>
          {lastError.message}
        </p>
      )}
    </li>
  )
}
