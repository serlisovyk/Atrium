export const TASK_PRIORITY = {
  NONE: 'none',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
} as const

export const DEFAULT_TASK_PRIORITY = TASK_PRIORITY.NONE

export const TASK_TITLE_MIN_LENGTH = 1

export const TASK_TITLE_MAX_LENGTH = 200

export const TASK_DESCRIPTION_MAX_LENGTH = 20000

export const TASK_ESTIMATE_STEP_MINUTES = 15

export const TASK_ESTIMATE_MAX_MINUTES = 2400

export const TASK_POINTS = [1, 2, 3, 5, 8, 13] as const

export const TASK_LABELS_MAX = 100

export const TASK_NUMBER_MAX = 2147483647
