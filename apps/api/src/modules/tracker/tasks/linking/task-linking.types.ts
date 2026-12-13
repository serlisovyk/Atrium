import type { TASK_EVENT_TYPE } from '@atrium/shared'

export type LinkEventType =
  typeof TASK_EVENT_TYPE.LINK_ADDED | typeof TASK_EVENT_TYPE.LINK_REMOVED
