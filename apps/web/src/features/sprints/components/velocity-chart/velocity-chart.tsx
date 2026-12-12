import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { BarChart, LoadError, Skeleton, VisuallyHidden } from '@atrium/ui'
import { useVelocityChart } from '../../hooks'
import type { VelocityChartProps } from '../../types'
import { SprintBurndown } from '../sprint-burndown'
import styles from './velocity-chart.module.css'

export function VelocityChart({ projectKey }: VelocityChartProps) {
  const { t } = useTranslation()

  const headingId = useId()

  const {
    sprints,
    labels,
    series,
    reference,
    isEmpty,
    isPending,
    isFailed,
    refetch,
  } = useVelocityChart(projectKey)

  const isReady = !isPending && !isFailed && !isEmpty

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={isPending}
      className={styles.velocity}
    >
      <h2 id={headingId} className={styles.title}>
        {t('sprints.velocity.title')}
      </h2>
      {isPending && (
        <>
          <VisuallyHidden>{t('sprints.velocity.loading')}</VisuallyHidden>
          <Skeleton shape="block" />
        </>
      )}
      {isFailed && (
        <LoadError
          message={t('sprints.velocity.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && <p className={styles.empty}>{t('sprints.velocity.empty')}</p>}
      {isReady && (
        <>
          <BarChart
            label={t('sprints.velocity.label')}
            labels={labels}
            series={series}
            xAxisLabel={t('sprints.velocity.xAxis')}
            yAxisLabel={t('sprints.velocity.yAxis')}
            reference={reference}
          />
          <ul className={styles.list}>
            {sprints.map(({ id, name }) => (
              <li key={id}>
                <SprintBurndown
                  projectKey={projectKey}
                  sprintId={id}
                  sprintName={name}
                  today={null}
                  title={t('sprints.burndown.titleOf', { name })}
                  level={3}
                  isRemembered={false}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
