import { TASK_KEY_SEPARATOR, type Task, type TaskWithWatch } from '@atrium/shared'
import { toDateOnly } from '@shared/utils'
import type {
  SubtaskLinkRow,
  SubtaskProgress,
  TaskKeyParts,
  TaskRow,
  TaskSpent,
} from './tasks.types'
import type { TaskWatchState } from './watchers'

export function toLabelIds(labels: TaskRow['labels']): string[] {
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

export function toParentIds(parentIds: readonly (string | null)[]): string[] {
  return [...new Set(parentIds)].filter((parentId) => parentId !== null)
}
