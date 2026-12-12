import type { TASK_SPRINT_FILTER } from '@atrium/shared'

export type BoardSprintScope =
  typeof TASK_SPRINT_FILTER.ACTIVE | typeof TASK_SPRINT_FILTER.ALL
