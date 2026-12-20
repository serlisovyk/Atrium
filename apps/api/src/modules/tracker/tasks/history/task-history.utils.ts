import {
  TASK_EVENT_TYPE,
  type StatusCategory,
  type TaskEventChange,
} from '@atrium/shared'
import { toDateOnly } from '@shared/utils'
import { toLabelIds } from '../tasks.utils'
import type { TaskSnapshot, TaskSnapshotSource } from './task-history.types'

export function toTaskSnapshot(
  source: TaskSnapshotSource,
  category: StatusCategory,
): TaskSnapshot {
  const {
    title,
    description,
    statusId,
    assigneeId,
    dueDate,
    estimateMinutes,
    points,
    sprintId,
    priority,
    parentId,
    labels,
  } = source

  return {
    title,
    description,
    statusId,
    category,
    assigneeId,
    dueDate: toDateOnly(dueDate),
    estimateMinutes,
    points,
    sprintId,
    priority,
    parentId,
    labelIds: toLabelIds(labels),
  }
}

export function toTaskChanges(
  before: TaskSnapshot,
  after: TaskSnapshot,
): TaskEventChange[] {
  const changes: TaskEventChange[] = []

  if (before.statusId !== after.statusId) {
    changes.push({
      type: TASK_EVENT_TYPE.STATUS_CHANGED,
      before: { statusId: before.statusId, category: before.category },
      after: { statusId: after.statusId, category: after.category },
    })
  }

  if (before.assigneeId !== after.assigneeId) {
    changes.push({
      type: TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
      before: { assigneeId: before.assigneeId },
      after: { assigneeId: after.assigneeId },
    })
  }

  if (before.priority !== after.priority) {
    changes.push({
      type: TASK_EVENT_TYPE.PRIORITY_CHANGED,
      before: { priority: before.priority },
      after: { priority: after.priority },
    })
  }

  if (before.dueDate !== after.dueDate) {
    changes.push({
      type: TASK_EVENT_TYPE.DUE_DATE_CHANGED,
      before: { dueDate: before.dueDate },
      after: { dueDate: after.dueDate },
    })
  }

  if (before.estimateMinutes !== after.estimateMinutes) {
    changes.push({
      type: TASK_EVENT_TYPE.ESTIMATE_CHANGED,
      before: { estimateMinutes: before.estimateMinutes },
      after: { estimateMinutes: after.estimateMinutes },
    })
  }

  if (before.parentId !== after.parentId) {
    changes.push({
      type: TASK_EVENT_TYPE.PARENT_CHANGED,
      before: { parentId: before.parentId },
      after: { parentId: after.parentId },
    })
  }

  if (before.title !== after.title) {
    changes.push({
      type: TASK_EVENT_TYPE.TITLE_CHANGED,
      before: { title: before.title },
      after: { title: after.title },
    })
  }

  if (before.description !== after.description) {
    changes.push({
      type: TASK_EVENT_TYPE.DESCRIPTION_CHANGED,
      before: null,
      after: null,
    })
  }

  if (before.labelIds.join() !== after.labelIds.join()) {
    changes.push({
      type: TASK_EVENT_TYPE.LABELS_CHANGED,
      before: { labelIds: before.labelIds },
      after: { labelIds: after.labelIds },
    })
  }

  if (before.sprintId !== after.sprintId) {
    changes.push({
      type: TASK_EVENT_TYPE.SPRINT_CHANGED,
      before: { sprintId: before.sprintId },
      after: { sprintId: after.sprintId },
    })
  }

  if (before.points !== after.points) {
    changes.push({
      type: TASK_EVENT_TYPE.POINTS_CHANGED,
      before: { points: before.points },
      after: { points: after.points },
    })
  }

  return changes
}
