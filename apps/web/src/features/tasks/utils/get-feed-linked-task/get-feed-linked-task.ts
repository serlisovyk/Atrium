import { TASK_EVENT_TYPE } from '@atrium/shared'
import type { TaskFeedEvent } from '../../types'

export function getFeedLinkedTask(event: TaskFeedEvent) {
  if (event.type === TASK_EVENT_TYPE.LINK_ADDED) return event.after.task

  if (event.type === TASK_EVENT_TYPE.LINK_REMOVED) return event.before.task

  return undefined
}
