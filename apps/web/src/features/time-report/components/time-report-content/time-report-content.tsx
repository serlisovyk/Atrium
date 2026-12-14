import { useTranslation } from 'react-i18next'
import { EmptyState } from '@atrium/ui'
import type { TimeReportContentProps } from '../../types'
import { TimeReportPeople } from '../time-report-people'
import { TimeReportTasks } from '../time-report-tasks'

export function TimeReportContent({ report, projectKey }: TimeReportContentProps) {
  const { t } = useTranslation()

  const { people, tasks, spentMinutes, estimateMinutes } = report

  const hasTime = spentMinutes > 0

  const hasTasks = tasks.length > 0

  const taskCount = tasks.filter((task) => task.spentMinutes > 0).length

  return (
    <>
      {hasTime && (
        <TimeReportPeople
          people={people}
          spentMinutes={spentMinutes}
          taskCount={taskCount}
        />
      )}
      {!hasTime && <EmptyState title={t('timeReport.empty.title')} />}
      {hasTasks && (
        <TimeReportTasks
          tasks={tasks}
          estimateMinutes={estimateMinutes}
          spentMinutes={spentMinutes}
          projectKey={projectKey}
        />
      )}
    </>
  )
}
