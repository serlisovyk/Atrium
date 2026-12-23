import type { TFunction } from 'i18next'
import { TASK_EVENT_TYPE, type Sprint, type TaskLinkGroup } from '@atrium/shared'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import { getPersonName } from '@shared/utils/get-person-name'
import type { TaskFeedEvent } from '../../types'
import { formatEstimate } from '../format-estimate'
import { getChangeContext } from '../get-change-context'

function formatOrEmpty<Value>(
  value: Value | null,
  format: (present: Value) => string,
) {
  if (value === null) return ''

  return format(value)
}

function joinNames(labels: readonly { name: string }[]) {
  return labels.map(({ name }) => name).join(', ')
}

function getLabelsContext(addedCount: number, removedCount: number) {
  if (addedCount > 0 && removedCount > 0) return 'both'
  if (addedCount > 0) return 'added'
  if (removedCount > 0) return 'removed'

  return 'none'
}

export function getFeedEventText(
  event: TaskFeedEvent,
  t: TFunction,
  language: string,
) {
  const units = { hours: t('tasks.units.hours'), minutes: t('tasks.units.minutes') }

  const statusName = (status: { name: string } | null) => {
    return status?.name ?? t('tasks.feed.deletedStatus')
  }

  const sprintName = (sprint: Pick<Sprint, 'name'> | null) => {
    const name = sprint?.name ?? t('tasks.feed.deletedSprint')

    return name
  }

  const linkGroupName = (group: TaskLinkGroup) => {
    return t(`tasks.options.linkGroup.${group}`).toLocaleLowerCase(language)
  }

  const personName = (person: { name: string } | null) => {
    return getPersonName(person?.name, t)
  }

  switch (event.type) {
    case TASK_EVENT_TYPE.STATUS_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.statusChanged', {
        from: statusName(before.status),
        to: statusName(after.status),
      })
    }
    case TASK_EVENT_TYPE.ASSIGNEE_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.assignee', {
        context: getChangeContext(before.assigneeId, after.assigneeId),
        from: formatOrEmpty(before.assigneeId, () => personName(before.assignee)),
        to: formatOrEmpty(after.assigneeId, () => personName(after.assignee)),
      })
    }
    case TASK_EVENT_TYPE.PRIORITY_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.priorityChanged', {
        from: t(`tasks.options.priority.${before.priority}`),
        to: t(`tasks.options.priority.${after.priority}`),
      })
    }
    case TASK_EVENT_TYPE.DUE_DATE_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.dueDate', {
        context: getChangeContext(before.dueDate, after.dueDate),
        from: formatOrEmpty(before.dueDate, (date) =>
          formatCalendarDate(date, language),
        ),
        to: formatOrEmpty(after.dueDate, (date) =>
          formatCalendarDate(date, language),
        ),
      })
    }
    case TASK_EVENT_TYPE.ESTIMATE_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.estimate', {
        context: getChangeContext(before.estimateMinutes, after.estimateMinutes),
        from: formatOrEmpty(before.estimateMinutes, (minutes) => {
          return formatEstimate(minutes, units)
        }),
        to: formatOrEmpty(after.estimateMinutes, (minutes) => {
          return formatEstimate(minutes, units)
        }),
      })
    }
    case TASK_EVENT_TYPE.SPRINT_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.sprint', {
        context: getChangeContext(before.sprintId, after.sprintId),
        from: formatOrEmpty(before.sprintId, () => sprintName(before.sprint)),
        to: formatOrEmpty(after.sprintId, () => sprintName(after.sprint)),
      })
    }
    case TASK_EVENT_TYPE.POINTS_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.points', {
        context: getChangeContext(before.points, after.points),
        from: formatOrEmpty(before.points, String),
        to: formatOrEmpty(after.points, String),
      })
    }
    case TASK_EVENT_TYPE.PARENT_CHANGED: {
      const { before, after } = event

      return t('tasks.feed.events.parent', {
        context: getChangeContext(before.parentId, after.parentId),
      })
    }
    case TASK_EVENT_TYPE.LINK_ADDED:
      return t('tasks.feed.events.linkAdded', {
        group: linkGroupName(event.after.group),
      })
    case TASK_EVENT_TYPE.LINK_REMOVED:
      return t('tasks.feed.events.linkRemoved', {
        group: linkGroupName(event.before.group),
      })
    case TASK_EVENT_TYPE.ATTACHMENT_ADDED:
      return t('tasks.feed.events.attachmentAdded', { name: event.after.name })
    case TASK_EVENT_TYPE.ATTACHMENT_REMOVED:
      return t('tasks.feed.events.attachmentRemoved', { name: event.before.name })
    case TASK_EVENT_TYPE.TITLE_CHANGED:
      return t('tasks.feed.events.titleChanged', {
        from: event.before.title,
        to: event.after.title,
      })
    case TASK_EVENT_TYPE.CREATED:
      return t('tasks.feed.events.created')
    case TASK_EVENT_TYPE.DESCRIPTION_CHANGED:
      return t('tasks.feed.events.descriptionChanged')
    case TASK_EVENT_TYPE.DELETED:
      return t('tasks.feed.events.deleted')
    case TASK_EVENT_TYPE.RESTORED:
      return t('tasks.feed.events.restored')
    case TASK_EVENT_TYPE.LABELS_CHANGED: {
      const before = event.before.labels
      const after = event.after.labels

      const added = after.filter(
        ({ id }) => !before.some((label) => label.id === id),
      )
      const removed = before.filter(
        ({ id }) => !after.some((label) => label.id === id),
      )

      return t('tasks.feed.events.labels', {
        context: getLabelsContext(added.length, removed.length),
        added: joinNames(added),
        removed: joinNames(removed),
      })
    }
  }
}
