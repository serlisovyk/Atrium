import { CalendarDays, Flag, Gauge, ListChecks } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { TASK_PRIORITY } from '@atrium/shared'
import { Avatar, Badge, ICON_STROKE_WIDTH, VisuallyHidden } from '@atrium/ui'
import {
  TaskAttachmentMark,
  TaskBlockedMark,
  TaskLink,
  TaskTimerIcon,
} from '@features/tasks'
import type { BoardCardContentProps } from '../../types'
import { BoardCardLabels } from '../board-card-labels'
import styles from './board-card-content.module.css'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'

export function BoardCardContent(props: BoardCardContentProps) {
  const {
    card,
    projectKey,
    projectName,
    isLifted = false,
    isPrefetchPaused = false,
    linkRef,
    'aria-describedby': describedBy,
  } = props
  const { task, assignee, labels, parentKey, isOverdue, statusColor } = card
  const {
    key,
    number,
    title,
    priority,
    dueDate,
    points,
    parentId,
    subtaskProgress,
    isBlocked,
    attachmentCount,
  } = task

  const { t, i18n } = useTranslation()

  const hasPriority = priority !== TASK_PRIORITY.NONE
  const priorityLabel = t(`tasks.options.priority.${priority}`)
  const dueLabel = dueDate ? formatCalendarDate(dueDate, i18n.language) : ''
  const { done, total } = subtaskProgress

  return (
    <div className={styles.card} data-lifted={isLifted} data-status={statusColor}>
      <div className={styles.top}>
        <Badge>{key}</Badge>
        {projectName && <span className={styles.project}>{projectName}</span>}
        <TaskTimerIcon taskId={task.id} />
        {parentId && (
          <span className={styles.parent}>
            {parentKey
              ? t('board.card.subtaskOf', { key: parentKey })
              : t('board.card.subtask')}
          </span>
        )}
        {assignee && (
          <span className={styles.assignee}>
            <Avatar
              id={assignee.userId}
              name={assignee.name}
              src={assignee.avatarUrl}
            />
          </span>
        )}
      </div>
      <p className={styles.title}>
        <TaskLink
          projectKey={projectKey}
          number={number}
          className={styles.link}
          isPrefetchPaused={isLifted || isPrefetchPaused}
          ref={linkRef}
          aria-describedby={describedBy}
        >
          {title}
        </TaskLink>
      </p>
      {labels.length > 0 && <BoardCardLabels labels={labels} />}
      <div className={styles.meta}>
        {isBlocked && <TaskBlockedMark />}
        {hasPriority && (
          <span
            className={styles.metaItem}
            data-priority={priority}
            title={priorityLabel}
          >
            <Flag
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            <span className={styles.label}>{priorityLabel}</span>
          </span>
        )}
        {dueDate && (
          <span
            className={styles.metaItem}
            data-overdue={isOverdue}
            title={dueLabel}
          >
            <CalendarDays
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            <span className={styles.label}>{dueLabel}</span>
            {isOverdue && <VisuallyHidden>{t('board.card.overdue')}</VisuallyHidden>}
          </span>
        )}
        {points !== null && (
          <span className={styles.metaItem}>
            <Gauge
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            <VisuallyHidden>{t('board.card.points')}</VisuallyHidden>
            {points}
          </span>
        )}
        {attachmentCount > 0 && <TaskAttachmentMark count={attachmentCount} />}
        {total > 0 && (
          <span className={styles.metaItem} title={t('tasks.subtasks.title')}>
            <ListChecks
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            {t('board.card.progress', { done, total })}
          </span>
        )}
      </div>
    </div>
  )
}
