import {
  rankBetween,
  TASK_EVENT_TYPE,
  TASK_KEY_SEPARATOR,
  WORKSPACE_ROLE,
  type StatusCategory,
  type Task,
  type TaskEventChange,
  type TaskWithWatch,
  type UpdateTaskRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import { toDateOnly, withInitialRanks } from '@shared/utils'
import { toClosedAt } from './tasks-closed.utils'
import { GUEST_TASK_FIELD, TASK_RANK_MAX_LENGTH } from './tasks.constants'
import type {
  FeedCursor,
  RankedTask,
  SubtaskProgress,
  SubtaskLinkRow,
  TaskMovePlan,
  TaskAccessRow,
  TaskKeyParts,
  TaskRow,
  TaskSnapshot,
  TaskSnapshotSource,
  TaskSpent,
} from './tasks.types'
import { ACTIVE_TASK } from './active'
import type { TaskWatchState } from './watchers'

function toLabelIds(labels: TaskRow['labels']): string[] {
  return labels.map(({ labelId }) => labelId).toSorted()
}

export function toTask(
  row: TaskRow,
  projectKey: string,
  subtaskProgress: SubtaskProgress,
  spent: TaskSpent,
  isBlocked: boolean,
): Task {
  const { dueDate, closedAt, createdAt, updatedAt, labels, parent, ...task } = row

  const parentKey = parent ? toTaskKey(projectKey, parent.number) : null

  return {
    ...task,
    key: toTaskKey(projectKey, task.number),
    parentKey,
    dueDate: toDateOnly(dueDate),
    subtaskProgress,
    isBlocked,
    ...spent,
    labelIds: toLabelIds(labels),
    closedAt: closedAt?.toISOString() ?? null,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function toTaskWithWatch(
  task: Task,
  isSaved: boolean,
  watchState: TaskWatchState,
): TaskWithWatch {
  return { ...task, isSaved, ...watchState }
}

export function toTaskKey(projectKey: string, number: number): string {
  return `${projectKey}${TASK_KEY_SEPARATOR}${number}`
}

export function parseTaskKey(taskKey: string): TaskKeyParts {
  const [projectKey = '', number = ''] = taskKey.split(TASK_KEY_SEPARATOR)

  return { projectKey, number: Number(number) }
}

export function toSpentByTask(
  taskIds: readonly string[],
  subtasks: readonly SubtaskLinkRow[],
  sums: ReadonlyMap<string, number>,
): Map<string, TaskSpent> {
  const subtaskSums = new Map<string, number>()

  for (const { id, parentId } of subtasks) {
    if (parentId === null) continue

    const subtaskSpent = sums.get(id) ?? 0

    subtaskSums.set(parentId, (subtaskSums.get(parentId) ?? 0) + subtaskSpent)
  }

  const spentByTask = new Map<string, TaskSpent>()

  for (const taskId of taskIds) {
    const spentMinutes = sums.get(taskId) ?? 0

    const spentWithSubtasksMinutes = spentMinutes + (subtaskSums.get(taskId) ?? 0)

    spentByTask.set(taskId, { spentMinutes, spentWithSubtasksMinutes })
  }

  return spentByTask
}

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

export function canMoveTask(
  role: WorkspaceRole,
  userId: string,
  { assigneeId }: TaskAccessRow,
): boolean {
  return role !== WORKSPACE_ROLE.GUEST || assigneeId === userId
}

export function canUpdateTask(
  role: WorkspaceRole,
  userId: string,
  task: TaskAccessRow,
  body: UpdateTaskRequest,
): boolean {
  if (role !== WORKSPACE_ROLE.GUEST) return true

  const isStatusOnly = Object.keys(body).every((field) => field === GUEST_TASK_FIELD)

  return isStatusOnly && canMoveTask(role, userId, task)
}

function rankAt(items: readonly RankedTask[], slot: number): string | null {
  const previous = items[slot - 1]?.rank ?? null
  const next = items[slot]?.rank ?? null

  if (previous !== null && next !== null && previous >= next) return null

  const rank = rankBetween(previous, next)

  if (rank.length > TASK_RANK_MAX_LENGTH) return null

  return rank
}

function slotOf(
  others: readonly RankedTask[],
  beforeIndex: number,
  afterIndex: number,
): number {
  if (beforeIndex !== -1) return beforeIndex + 1

  if (afterIndex === -1) return others.length

  return afterIndex
}

export function planTaskMove(
  column: readonly RankedTask[],
  id: string,
  beforeId: string | null,
  afterId: string | null,
): TaskMovePlan | null {
  const others = column.filter((task) => task.id !== id)

  const beforeIndex = others.findIndex((task) => task.id === beforeId)
  const afterIndex = others.findIndex((task) => task.id === afterId)

  const isBeforeMissing = beforeId !== null && beforeIndex === -1
  const isAfterMissing = afterId !== null && afterIndex === -1
  const isMisordered =
    beforeId !== null && afterId !== null && beforeIndex >= afterIndex

  if (isBeforeMissing || isAfterMissing || isMisordered) return null

  const slot = slotOf(others, beforeIndex, afterIndex)

  const rank = rankAt(others, slot)

  if (rank !== null) return { rank, renumbered: [] }

  const renumbered = withInitialRanks(others)

  return {
    rank: rankBetween(
      renumbered[slot - 1]?.rank ?? null,
      renumbered[slot]?.rank ?? null,
    ),
    renumbered,
  }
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

export function toUpdateClosedAt(
  statusId: string | undefined,
  category: StatusCategory,
  prior: Pick<TaskRow, 'closedAt'>,
  now: Date,
): Date | null | undefined {
  if (statusId === undefined) return undefined

  return toClosedAt(category, prior.closedAt, now)
}

export function toPoints(
  points: Task['points'] | undefined,
  parentId: string | null | undefined,
): Task['points'] | undefined {
  if (parentId) return null

  return points
}

export function toParentId(
  requested: string | null | undefined,
  current: string | null,
): string | null {
  if (requested === undefined) return current

  return requested
}

export function toDueDate(dueDate: string | null | undefined) {
  if (dueDate === null || dueDate === undefined) return dueDate

  return new Date(dueDate)
}

export function toOlderThan(cursor: FeedCursor) {
  const { createdAt, id } = cursor

  return {
    OR: [
      { createdAt: { lt: createdAt } },
      { createdAt: { equals: createdAt }, id: { lt: id } },
    ],
  }
}

export function toSprintTasksWhere(
  projectId: string,
  sprintId: string,
  taskIds: readonly string[],
): Prisma.TaskWhereInput {
  return {
    projectId,
    parentId: null,
    ...ACTIVE_TASK,
    OR: [{ sprintId }, { id: { in: [...taskIds] } }],
  }
}

export function toParentIds(parentIds: readonly (string | null)[]): string[] {
  return [...new Set(parentIds)].filter((parentId) => parentId !== null)
}

export function toTrashListWhere(projectId: string): Prisma.TaskWhereInput {
  return { projectId, deletedAt: { not: null }, deletedWithParent: false }
}
