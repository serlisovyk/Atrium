import { useTranslation } from 'react-i18next'
import { LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { SKELETON_ROWS } from '../../constants'
import { useTimeReport } from '../../hooks'
import type { TimeReportProps } from '../../types'
import { TimeReportContent } from '../time-report-content'
import { TimeReportFilters } from '../time-report-filters'
import styles from './time-report.module.css'

export function TimeReport({ projectKey, hasSprints }: TimeReportProps) {
  const { t } = useTranslation()

  const {
    report,
    sprints,
    sprintValue,
    days,
    isPending,
    isFailed,
    changeSprint,
    changeDay,
    refetch,
  } = useTimeReport(projectKey, hasSprints)

  return (
    <section aria-label={t('timeReport.label')} className={styles.report}>
      <TimeReportFilters
        sprints={sprints}
        sprintValue={sprintValue}
        days={days}
        onSprintChange={changeSprint}
        onDayChange={changeDay}
      />
      {isPending && (
        <SkeletonList label={t('timeReport.loading')} count={SKELETON_ROWS}>
          <Skeleton shape="block" />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('timeReport.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {report && <TimeReportContent report={report} projectKey={projectKey} />}
    </section>
  )
}
