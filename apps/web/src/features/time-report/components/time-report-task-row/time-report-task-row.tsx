import { Badge } from '@atrium/ui'
import { TaskLink, formatEstimate, useEstimateUnits } from '@features/tasks'
import type { TimeReportTaskRowProps } from '../../types'
import { TimeReportDifference } from '../time-report-difference'
import { TimeReportNoEstimate } from '../time-report-no-estimate'
import styles from './time-report-task-row.module.css'

export function TimeReportTaskRow({ task, projectKey }: TimeReportTaskRowProps) {
  const { key, number, title, estimateMinutes, spentMinutes, differenceMinutes } =
    task

  const units = useEstimateUnits()

  return (
    <tr>
      <th scope="row">
        <Badge>{key}</Badge>{' '}
        <TaskLink projectKey={projectKey} number={number} className={styles.link}>
          {title}
        </TaskLink>
      </th>
      <td>
        {estimateMinutes === null && <TimeReportNoEstimate />}
        {estimateMinutes !== null && formatEstimate(estimateMinutes, units)}
      </td>
      <td>{formatEstimate(spentMinutes, units)}</td>
      <td>
        <TimeReportDifference difference={differenceMinutes} />
      </td>
    </tr>
  )
}
