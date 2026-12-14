import { TASK_LINK_GROUP, TASK_LINK_TYPE, type TaskLinkGroup } from '@atrium/shared'
import type { TaskLinkRequest } from '../../types'
import { parseTaskKey } from '../parse-task-key'

const TYPE_OF_GROUP = {
  [TASK_LINK_GROUP.BLOCKS]: TASK_LINK_TYPE.BLOCKS,
  [TASK_LINK_GROUP.BLOCKED_BY]: TASK_LINK_TYPE.BLOCKS,
  [TASK_LINK_GROUP.RELATES]: TASK_LINK_TYPE.RELATES,
  [TASK_LINK_GROUP.DUPLICATES]: TASK_LINK_TYPE.DUPLICATES,
  [TASK_LINK_GROUP.DUPLICATED_BY]: TASK_LINK_TYPE.DUPLICATES,
} as const

const REVERSED_GROUPS: readonly TaskLinkGroup[] = [
  TASK_LINK_GROUP.BLOCKED_BY,
  TASK_LINK_GROUP.DUPLICATED_BY,
]

export function toLinkRequest(
  group: TaskLinkGroup,
  taskKey: string,
  targetKey: string,
): TaskLinkRequest {
  const type = TYPE_OF_GROUP[group]

  if (REVERSED_GROUPS.includes(group)) {
    return { ...parseTaskKey(targetKey), request: { type, taskKey } }
  }

  return { ...parseTaskKey(taskKey), request: { type, taskKey: targetKey } }
}
