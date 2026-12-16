import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, ConfirmDialog, Spinner } from '@atrium/ui'
import { formatDateTime } from '@shared/utils/format-date-time'
import { useRunAdminJob } from '../../hooks'
import {
  formatDuration,
  getJobStatus,
  getJobTitleKey,
  parseDailyPattern,
} from '../../utils'
import type { AdminJobItemProps } from '../../types'
import styles from './admin-job-item.module.css'

export function AdminJobItem(props: AdminJobItemProps) {
  const { job, runState, onQueued, onRefresh } = props

  const { t, i18n } = useTranslation()

  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

  const { run, isPending, isConflict, isFailed } = useRunAdminJob({ job, onQueued })

  const { name, pattern, nextRunAt, lastRun, lastError } = job

  const status = getJobStatus(job)

  const titleKey = getJobTitleKey(name)

  const title = titleKey ? t(titleKey) : name

  const isBusy = isPending || runState === 'running'

  const dailyTime = pattern === null ? undefined : parseDailyPattern(pattern)

  const schedule =
    dailyTime === undefined
      ? (pattern ?? t('admin.jobs.schedule.none'))
      : t('admin.jobs.schedule.daily', { time: dailyTime })

  return (
    <li className={styles.item}>
      <div className={styles.heading}>
        <div className={styles.names}>
          <p className={styles.title}>{title}</p>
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
      <div className={styles.actions}>
        <Button
          variant="secondary"
          disabled={isBusy}
          aria-label={t('admin.jobs.item.runLabel', { name: title })}
          onClick={() => setIsConfirmOpen(true)}
        >
          {t('admin.jobs.item.run')}
        </Button>
        {isBusy && (
          <span className={styles.progress}>
            <Spinner label={t('admin.jobs.item.running')} />
            <span aria-hidden="true">{t('admin.jobs.item.running')}</span>
          </span>
        )}
        {runState === 'stale' && (
          <>
            <span className={styles.meta}>{t('admin.jobs.item.stillRunning')}</span>
            <Button variant="secondary" onClick={onRefresh}>
              {t('admin.jobs.item.refresh')}
            </Button>
          </>
        )}
      </div>
      {isConflict && runState !== 'idle' && (
        <p role="alert">{t('admin.jobs.item.conflict')}</p>
      )}
      {isFailed && <p role="alert">{t('admin.jobs.item.runError')}</p>}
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
      <ConfirmDialog
        title={t('admin.jobs.run.title')}
        description={t('admin.jobs.run.description', { name: title })}
        confirmLabel={t('admin.jobs.run.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isConfirmOpen}
        onConfirm={run}
        onClose={() => setIsConfirmOpen(false)}
      />
    </li>
  )
}
