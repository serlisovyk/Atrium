import { useTranslation } from 'react-i18next'
import { ScrollTable } from '@atrium/ui'
import { formatEstimate, useEstimateUnits } from '@features/tasks'
import { getPersonName } from '@shared/utils/get-person-name'
import type { AnalyticsWorkloadTableProps } from '../../types'

export function AnalyticsWorkloadTable({ workload }: AnalyticsWorkloadTableProps) {
  const { t } = useTranslation()

  const units = useEstimateUnits()

  const { people, unassigned } = workload

  const title = t('analytics.workload.title')

  return (
    <ScrollTable label={title}>
      <thead>
        <tr>
          <th scope="col">{t('analytics.workload.person')}</th>
          <th scope="col">{t('analytics.workload.open')}</th>
          <th scope="col">{t('analytics.workload.estimate')}</th>
          <th scope="col">{t('analytics.workload.overdue')}</th>
          <th scope="col">{t('analytics.workload.closed')}</th>
          <th scope="col">{t('analytics.workload.logged')}</th>
        </tr>
      </thead>
      <tbody>
        {people.map((person) => (
          <tr key={person.userId}>
            <th scope="row">{getPersonName(person.name, t)}</th>
            <td>{person.openTasks}</td>
            <td>{formatEstimate(person.openEstimateMinutes, units)}</td>
            <td>{person.overdueTasks}</td>
            <td>{person.closedTasks}</td>
            <td>{formatEstimate(person.loggedMinutes, units)}</td>
          </tr>
        ))}
        <tr>
          <th scope="row">{t('analytics.workload.unassigned')}</th>
          <td>{unassigned.openTasks}</td>
          <td>{formatEstimate(unassigned.openEstimateMinutes, units)}</td>
          <td>{unassigned.overdueTasks}</td>
          <td>{unassigned.closedTasks}</td>
          <td>{t('analytics.cards.none')}</td>
        </tr>
      </tbody>
    </ScrollTable>
  )
}
