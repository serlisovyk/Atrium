import { TASK_EVENT_TYPE, WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import { canMoveTask } from '../tasks-access.utils'
import type { TaskAccessRow } from '../tasks.types'
import type { TaskEventInput } from '../history'
import { toLinkGroup, type TaskLinkRow } from '../links'
import type { LinkEventType } from './task-linking.types'

export function toLinkEvents(
  type: LinkEventType,
  link: TaskLinkRow,
  actorId: string,
): TaskEventInput[] {
  const { fromTaskId, toTaskId } = link

  return [fromTaskId, toTaskId].map((taskId) => {
    const isFromEnd = taskId === fromTaskId

    const payload = {
      linkType: link.type,
      group: toLinkGroup(link.type, isFromEnd),
      taskId: isFromEnd ? toTaskId : fromTaskId,
    }

    if (type === TASK_EVENT_TYPE.LINK_ADDED) {
      return { type, taskId, actorId, before: null, after: payload }
    }

    return { type, taskId, actorId, before: payload, after: null }
  })
}

export function canLinkTasks(
  role: WorkspaceRole,
  userId: string,
  task: TaskAccessRow,
  isSameProject: boolean,
): boolean {
  if (role !== WORKSPACE_ROLE.GUEST) return true

  return isSameProject && canMoveTask(role, userId, task)
}
