import { useTranslation } from 'react-i18next'
import { TASK_SPRINT_FILTER } from '@atrium/shared'
import { SegmentedSwitch } from '@atrium/ui'
import { CompleteSprintControl } from '@features/sprints'
import { formatDueDate } from '@features/tasks'
import type { BoardSprintHeaderProps } from '../../types'
import styles from './board-sprint-header.module.css'

export function BoardSprintHeader(props: BoardSprintHeaderProps) {
  const {
    projectKey,
    sprint,
    plannedSprints,
    scope,
    donePoints,
    openCount,
    canComplete,
    onScopeChange,
    onCompleted,
  } = props

  const { t, i18n } = useTranslation()

  const { name, number, goal, startDate, endDate, startPoints } = sprint

  const isSprint = scope === TASK_SPRINT_FILTER.ACTIVE

  const options = [
    {
      value: TASK_SPRINT_FILTER.ACTIVE,
      label: t('board.sprint.current', { number }),
    },
    { value: TASK_SPRINT_FILTER.ALL, label: t('board.sprint.all') },
  ]

  return (
    <section
      aria-label={isSprint ? name : t('board.sprint.all')}
      className={styles.header}
    >
      <SegmentedSwitch
        label={t('board.sprint.scope')}
        options={options}
        value={scope}
        onChange={onScopeChange}
      />
      {isSprint && (
        <>
          <div className={styles.info}>
            <span className={styles.name}>{name}</span>
            {startDate && endDate && (
              <span className={styles.dates}>
                {t('common.dateRange', {
                  start: formatDueDate(startDate, i18n.language),
                  end: formatDueDate(endDate, i18n.language),
                })}
              </span>
            )}
            {goal && <span className={styles.goal}>{goal}</span>}
            <span className={styles.points}>
              {t('board.sprint.points', {
                done: donePoints,
                total: startPoints ?? 0,
              })}
            </span>
          </div>
          {canComplete && (
            <span className={styles.complete}>
              <CompleteSprintControl
                projectKey={projectKey}
                sprint={sprint}
                openCount={openCount}
                plannedSprints={plannedSprints}
                onCompleted={onCompleted}
              />
            </span>
          )}
        </>
      )}
    </section>
  )
}
