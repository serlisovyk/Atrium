import {
  TASK_LINK_GROUP,
  TASK_LINK_TYPE,
  type TaskLinkGroup,
  type TaskLinks,
  type TaskLinkType,
} from '@atrium/shared'
import { toVisibleProjectsWhere } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import type { Prisma } from '@common/prisma'
import { toTaskKey } from '../tasks.utils'
import { ACTIVE_TASK } from '../active'
import type { TaskLinkEnds, TaskLinkViewRow } from './task-links.types'

export function toLinkEnds(
  type: TaskLinkType,
  sourceTaskId: string,
  targetTaskId: string,
): TaskLinkEnds {
  const isOrdered = type !== TASK_LINK_TYPE.RELATES || sourceTaskId < targetTaskId

  if (isOrdered) return { fromTaskId: sourceTaskId, toTaskId: targetTaskId }

  return { fromTaskId: targetTaskId, toTaskId: sourceTaskId }
}

export function toLinkGroup(type: TaskLinkType, isFromEnd: boolean): TaskLinkGroup {
  switch (type) {
    case TASK_LINK_TYPE.BLOCKS:
      if (isFromEnd) return TASK_LINK_GROUP.BLOCKS

      return TASK_LINK_GROUP.BLOCKED_BY
    case TASK_LINK_TYPE.DUPLICATES:
      if (isFromEnd) return TASK_LINK_GROUP.DUPLICATES

      return TASK_LINK_GROUP.DUPLICATED_BY
    default:
      return TASK_LINK_GROUP.RELATES
  }
}

export function toTaskLinks(
  taskId: string,
  rows: readonly TaskLinkViewRow[],
): TaskLinks {
  const links: TaskLinks = {
    [TASK_LINK_GROUP.BLOCKS]: [],
    [TASK_LINK_GROUP.BLOCKED_BY]: [],
    [TASK_LINK_GROUP.RELATES]: [],
    [TASK_LINK_GROUP.DUPLICATES]: [],
    [TASK_LINK_GROUP.DUPLICATED_BY]: [],
  }

  for (const row of rows) {
    const isFromEnd = row.fromTaskId === taskId

    const other = isFromEnd ? row.to : row.from

    links[toLinkGroup(row.type, isFromEnd)].push({
      id: row.id,
      key: toTaskKey(other.project.key, other.number),
      title: other.title,
      statusCategory: other.status.category,
    })
  }

  return links
}

export function toReadableWhere(
  context: WorkspaceContext,
  userId: string,
  taskId: string,
): Prisma.TaskLinkWhereInput {
  const projects = toVisibleProjectsWhere(context, userId)

  return {
    OR: [
      { fromTaskId: taskId, to: { project: projects, ...ACTIVE_TASK } },
      { toTaskId: taskId, from: { project: projects, ...ACTIVE_TASK } },
    ],
  }
}
