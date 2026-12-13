import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { formatEstimate, useEstimateUnits } from '@features/tasks'
import type { TimeReportTasksProps } from '../../types'
import { TimeReportTable } from '../time-report-table'
import { TimeReportTaskRow } from '../time-report-task-row'
import styles from './time-report-tasks.module.css'

export function TimeReportTasks(props: TimeReportTasksProps) {
  const { tasks, estimateMinutes, spentMinutes, projectKey } = props

  const { t } = useTranslation()

  const units = useEstimateUnits()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.heading}>
        {t('timeReport.tasks.title')}
      </h2>
      <TimeReportTable label={t('timeReport.tasks.title')}>
        <thead>
          <tr>
            <th scope="col">{t('timeReport.tasks.task')}</th>
            <th scope="col">{t('timeReport.tasks.estimate')}</th>
            <th scope="col">{t('timeReport.tasks.spent')}</th>
            <th scope="col">{t('timeReport.tasks.difference')}</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <TimeReportTaskRow key={task.key} task={task} projectKey={projectKey} />
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t('timeReport.tasks.total')}</th>
            <td>{formatEstimate(estimateMinutes, units)}</td>
            <td>{formatEstimate(spentMinutes, units)}</td>
            <td />
          </tr>
        </tfoot>
      </TimeReportTable>
    </section>
  )
}
