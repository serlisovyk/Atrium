import { useTranslation } from 'react-i18next'
import { TASK_SPRINT_FILTER } from '@atrium/shared'
import { Badge, SegmentedSwitch } from '@atrium/ui'
import { CompleteSprintControl } from '@features/sprints'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import { SPRINT_META_SEPARATOR } from '../../constants'
import type { BoardSprintHeaderProps } from '../../types'
import { BoardSprintProgress } from '../board-sprint-progress'
import styles from './board-sprint-header.module.css'

export function BoardSprintHeader(props: BoardSprintHeaderProps) {
  const {
    projectKey,
    sprint,
    plannedSprints,
    scope,
    today,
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

  const dates =
    startDate && endDate
      ? t('common.dateRange', {
          start: formatCalendarDate(startDate, i18n.language),
          end: formatCalendarDate(endDate, i18n.language),
        })
      : ''

  const meta = [dates, goal].filter(Boolean).join(SPRINT_META_SEPARATOR)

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
            <div className={styles.title}>
              <span className={styles.name}>{name}</span>
              <Badge>{t('board.sprint.active')}</Badge>
            </div>
            {meta && <span className={styles.meta}>{meta}</span>}
          </div>
          <div className={styles.progress}>
            <BoardSprintProgress
              donePoints={donePoints}
              totalPoints={startPoints ?? 0}
              endDate={endDate}
              today={today}
            />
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
