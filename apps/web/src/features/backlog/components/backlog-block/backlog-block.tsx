import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { SPRINT_STATE } from '@atrium/shared'
import { Badge } from '@atrium/ui'
import {
  CompleteSprintControl,
  DeleteSprintControl,
  EditSprintControl,
  StartSprintControl,
} from '@features/sprints'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import type { BacklogBlockProps } from '../../types'
import { BacklogTaskRow } from '../backlog-task-row'
import styles from './backlog-block.module.css'

export function BacklogBlock(props: BacklogBlockProps) {
  const {
    group,
    groups,
    statuses,
    projectKey,
    canMove,
    canManageSprints,
    today,
    movedTaskId,
    onMove,
  } = props

  const { sprint, tasks, points, openCount } = group

  const { t, i18n } = useTranslation()

  const headingId = useId()
  const blockedHintId = useId()

  const isActive = sprint?.state === SPRINT_STATE.ACTIVE

  const startDate = sprint?.startDate ?? null
  const endDate = sprint?.endDate ?? null

  const isPlanned = sprint?.state === SPRINT_STATE.PLANNED
  const canChange = canManageSprints && isPlanned

  const plannedSprints = groups.flatMap(({ sprint: other }) => {
    if (other?.state !== SPRINT_STATE.PLANNED) return []

    return [other]
  })

  const hasActiveSprint = groups.some(
    ({ sprint: other }) => other?.state === SPRINT_STATE.ACTIVE,
  )

  const emptyKey = sprint ? 'backlog.emptySprint' : 'backlog.emptyBacklog'

  return (
    <section aria-labelledby={headingId} className={styles.block}>
      <header className={styles.header}>
        <h2 id={headingId} className={styles.title}>
          {sprint?.name ?? t('backlog.title')}
        </h2>
        {isActive && <Badge>{t('backlog.active')}</Badge>}
        {startDate && endDate && (
          <span className={styles.dates}>
            {t('common.dateRange', {
              start: formatCalendarDate(startDate, i18n.language),
              end: formatCalendarDate(endDate, i18n.language),
            })}
          </span>
        )}
        {canChange && (
          <span className={styles.actions}>
            <StartSprintControl
              projectKey={projectKey}
              sprint={sprint}
              today={today}
              isBlocked={hasActiveSprint}
              blockedHintId={blockedHintId}
            />
            <EditSprintControl projectKey={projectKey} sprint={sprint} />
            <DeleteSprintControl projectKey={projectKey} sprint={sprint} />
          </span>
        )}
        {canManageSprints && isActive && (
          <span className={styles.actions}>
            <CompleteSprintControl
              projectKey={projectKey}
              sprint={sprint}
              openCount={openCount}
              plannedSprints={plannedSprints}
            />
          </span>
        )}
        <span className={styles.sums}>
          <span>{t('backlog.tasks', { value: tasks.length })}</span>
          <span>{t('backlog.points', { value: points })}</span>
        </span>
      </header>
      {canChange && hasActiveSprint && (
        <p id={blockedHintId} className={styles.hint}>
          {t('sprints.start.blocked')}
        </p>
      )}
      {sprint?.goal && <p className={styles.goal}>{sprint.goal}</p>}
      {tasks.length === 0 && <p className={styles.empty}>{t(emptyKey)}</p>}
      {tasks.length > 0 && (
        <ul className={styles.list}>
          {tasks.map((task) => (
            <BacklogTaskRow
              key={task.id}
              task={task}
              status={statuses.find(({ id }) => id === task.statusId)}
              groups={groups}
              projectKey={projectKey}
              canMove={canMove(task)}
              isMoved={task.id === movedTaskId}
              onMove={onMove}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
