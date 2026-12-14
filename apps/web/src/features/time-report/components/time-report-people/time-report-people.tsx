import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { formatEstimate, useEstimateUnits } from '@features/tasks'
import type { TimeReportPeopleProps } from '../../types'
import { TimeReportTable } from '../time-report-table'
import styles from './time-report-people.module.css'

export function TimeReportPeople({
  people,
  spentMinutes,
  taskCount,
}: TimeReportPeopleProps) {
  const { t } = useTranslation()

  const units = useEstimateUnits()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.heading}>
        {t('timeReport.people.title')}
      </h2>
      <TimeReportTable label={t('timeReport.people.title')}>
        <thead>
          <tr>
            <th scope="col">{t('timeReport.people.person')}</th>
            <th scope="col">{t('timeReport.people.spent')}</th>
            <th scope="col">{t('timeReport.people.tasks')}</th>
          </tr>
        </thead>
        <tbody>
          {people.map(
            ({ userId, name, spentMinutes: personMinutes, taskCount: count }) => (
              <tr key={userId}>
                <th scope="row">{name ?? t('timeReport.people.removed')}</th>
                <td>{formatEstimate(personMinutes, units)}</td>
                <td>{count}</td>
              </tr>
            ),
          )}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t('timeReport.people.team')}</th>
            <td>{formatEstimate(spentMinutes, units)}</td>
            <td>{taskCount}</td>
          </tr>
        </tfoot>
      </TimeReportTable>
    </section>
  )
}
