import {
  TASK_EVENT_TYPE,
  WORKSPACE_ROLE,
  type StatusCategory,
  type Task,
  type TaskEventChange,
  type UpdateTaskRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import { DATE_ONLY_LENGTH, GUEST_TASK_FIELD } from './tasks.constants'
import type {
  SubtaskProgress,
  TaskAccessRow,
  TaskRow,
  TaskSnapshot,
  TaskSnapshotSource,
} from './tasks.types'

function toDateOnly(date: Date | null): string | null {
  return date?.toISOString().slice(0, DATE_ONLY_LENGTH) ?? null
}

export function toTask(
  { dueDate, closedAt, createdAt, updatedAt, ...task }: TaskRow,
  projectKey: string,
  subtaskProgress: SubtaskProgress,
): Task {
  return {
    ...task,
    key: `${projectKey}-${task.number}`,
    dueDate: toDateOnly(dueDate),
    subtaskProgress,
    closedAt: closedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function toTaskSnapshot(
  {
    title,
    description,
    statusId,
    assigneeId,
    dueDate,
    estimateMinutes,
    priority,
    parentId,
  }: TaskSnapshotSource,
  category: StatusCategory,
): TaskSnapshot {
  return {
    title,
    description,
    statusId,
    category,
    assigneeId,
    dueDate: toDateOnly(dueDate),
    estimateMinutes,
    priority,
    parentId,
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

  return changes
}

export function canUpdateTask(
  role: WorkspaceRole,
  userId: string,
  { assigneeId }: TaskAccessRow,
  body: UpdateTaskRequest,
): boolean {
  if (role !== WORKSPACE_ROLE.GUEST) return true

  const isStatusOnly = Object.keys(body).every((field) => field === GUEST_TASK_FIELD)

  return isStatusOnly && assigneeId === userId
}

export function canDeleteTask(
  role: WorkspaceRole,
  userId: string,
  { creatorId }: TaskAccessRow,
): boolean {
  switch (role) {
    case WORKSPACE_ROLE.OWNER:
    case WORKSPACE_ROLE.ADMIN:
      return true
    case WORKSPACE_ROLE.MEMBER:
      return creatorId === userId
    default:
      return false
  }
}

export function toDueDate(dueDate: string | null | undefined) {
  if (dueDate === null || dueDate === undefined) return dueDate

  return new Date(dueDate)
}
