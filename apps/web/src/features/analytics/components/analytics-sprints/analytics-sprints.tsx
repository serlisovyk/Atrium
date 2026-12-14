import { useTranslation } from 'react-i18next'
import { Card } from '@atrium/ui'
import { BurndownChart, VelocityChart } from '@features/sprints'
import type { AnalyticsSprintsProps } from '../../types'
import styles from './analytics-sprints.module.css'

export function AnalyticsSprints({
  projectKey,
  sprints,
  today,
}: AnalyticsSprintsProps) {
  const { t } = useTranslation()

  const { active } = sprints

  return (
    <>
      <VelocityChart projectKey={projectKey} />
      {active && (
        <Card title={t('sprints.burndown.titleOf', { name: active.name })}>
          <div className={styles.chart}>
            <BurndownChart
              projectKey={projectKey}
              sprintId={active.id}
              sprintName={active.name}
              today={today}
            />
          </div>
        </Card>
      )}
    </>
  )
}
